import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const agent = 'MessySRMAP/0.6 (https://github.com/Renuadt/Messy; campus food catalog)';
const endpoint = 'https://commons.wikimedia.org/w/api.php';
const registry = 'src/data/commons-images.json';
const read = async (path) => JSON.parse(await readFile(path, 'utf8'));
const save = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n');
const clean = (value = '') =>
  value
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const words = (value) =>
  clean(value)
    .toLowerCase()
    .match(/[a-z0-9]+/g) ?? [];
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const acceptable =
  /^(https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)(?:\/[a-z-]+)?|publicdomain\/zero\/1\.0))\/?$/i;

async function request(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, {
      headers: { 'User-Agent': agent, 'Api-User-Agent': agent },
      signal: AbortSignal.timeout(18_000),
    });
    if (response.ok) return response;
    if (![429, 503].includes(response.status) || attempt === 2)
      throw new Error('Commons response ' + response.status);
    await setTimeout(
      Math.max(1500, Math.min(30_000, Number(response.headers.get('retry-after')) * 1000 || 4000)),
    );
  }
}

export function candidate(page, dish, reviewed = false) {
  const info = page.imageinfo?.[0];
  const fields = info?.extmetadata ?? {};
  const licenseUrl = fields.LicenseUrl?.value;
  const creator = clean(fields.Artist?.value);
  if (
    !info ||
    !/^image\/(jpeg|png|webp)$/.test(info.mime) ||
    !acceptable.test(licenseUrl ?? '') ||
    !creator ||
    !fields.LicenseShortName?.value ||
    fields.Restrictions?.value ||
    info.width < 360 ||
    info.height < 300 ||
    !/^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(info.thumburl ?? '')
  )
    return null;
  if (!/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(info.descriptionurl)) return null;
  const title = words(page.title.replace(/^File:/, ''));
  const description = words(fields.ImageDescription?.value ?? '');
  const keys = words(dish).filter((token) => token.length > 2 && !['with', 'cut', 'plain'].includes(token));
  if (!keys.length) return null;
  const shared = keys.filter((token) => title.includes(token));
  const contextual = keys.filter((token) => description.includes(token));
  if (!reviewed && !shared.length && contextual.length < keys.length) return null;
  const ratio = info.width / info.height;
  const score =
    (70 * shared.length) / keys.length +
    (20 * contextual.length) / keys.length +
    (ratio >= 0.7 && ratio <= 1.8 ? 7 : 0) +
    (info.width >= 650 ? 3 : 0);
  return {
    pageId: page.pageid,
    title: page.title,
    score: Math.round(score),
    thumbnailUrl: info.thumburl,
    description: clean(fields.ImageDescription?.value).slice(0, 220),
    attribution: {
      kind: 'licensed',
      creator,
      sourceUrl: info.descriptionurl,
      license: fields.LicenseShortName.value,
      licenseUrl,
    },
  };
}

async function discover(reportPath, inputPath) {
  const input = await read(inputPath ?? 'src/data/october-2026.json');
  const menus = input.snapshots?.map(({ menu }) => menu) ?? [input.menu ?? input];
  const names = [...new Set(menus.flatMap((menu) => Object.values(menu.dishes).map(({ name }) => name)))];
  const previous = await read(reportPath).catch(() => ({ results: {} }));
  const { normalizeDishName, resolveFoodImage } = await import('../src/prototype/food-catalog.ts');
  const curated = await read('scripts/category-approvals.json');
  const queries = new Map(curated.map(item => [normalizeDishName(item.dish), item.query ?? item.dish]));
  const searched = new Map(Object.entries(previous.results).map(([name, row]) => [normalizeDishName(name), row]));
  const result = previous.results;
  const prefixes = {
    'Medu Wada': 'Medu vada',
    'Steam Rice': 'Cooked rice',
    'Cut Watermelon': 'Watermelon',
    'Cut Papaya': 'Papaya',
    'Cut Pappya': 'Papaya',
  };
  let attempted = 0;
  let consecutiveErrors = 0;
  for (const name of names) {
    if (Object.hasOwn(result, name)) continue;
    const canonical = normalizeDishName(name);
    const resolved = resolveFoodImage(name);
    if (resolved && !resolved.category) {
      result[name] = { cached: true, candidates: [] };
      continue;
    }
    if (searched.has(canonical)) {
      result[name] = searched.get(canonical);
      continue;
    }
    const searchName = queries.get(canonical) ?? prefixes[name] ?? canonical;
    try {
      const query = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        generator: 'search',
        gsrnamespace: '6',
        gsrlimit: '5',
        gsrsearch: searchName,
        prop: 'imageinfo',
        iiprop: 'url|mime|size|extmetadata',
        iiurlwidth: '480',
        maxlag: '5',
      });
      const prefix = () => {
        query.delete('gsrnamespace');
        query.delete('gsrlimit');
        query.delete('gsrsearch');
        query.set('generator', 'allpages');
        query.set('gapnamespace', '6');
        query.set('gaplimit', '5');
        query.set('gapprefix', searchName.charAt(0).toUpperCase() + searchName.slice(1));
      };
      if (process.env.MESSY_COMMONS_PREFIX_ONLY === '1') prefix();
      let data = await (await request(endpoint + '?' + query)).json();
      if (data.error?.code === 'cirrussearch-too-busy-error' && query.get('generator') === 'search') {
        await setTimeout(1000);
        prefix();
        data = await (await request(endpoint + '?' + query)).json();
      }
      if (data.error) throw new Error(data.error.code ?? 'Commons API error');
      result[name] = {
        candidates: (data.query?.pages ?? [])
          .map((page) => candidate(page, name))
          .filter(Boolean)
          .sort((a, b) => b.score - a.score),
      };
      attempted++;
      consecutiveErrors = 0;
    } catch (error) {
      result[name] = { error: error.message, candidates: [] };
      consecutiveErrors++;
    }
    searched.set(canonical, result[name]);
    await save(reportPath, { scanned: Object.keys(result).length, total: names.length, results: result });
    if (consecutiveErrors >= 3)
      throw new Error('Three Commons requests failed in a row. Resume with the same report path.');
    await setTimeout(850);
  }
  await save(reportPath, { scanned: Object.keys(result).length, total: names.length, results: result });
  console.log(
    JSON.stringify({
      names: names.length,
      completed: Object.values(result).filter((item) => !item.error).length,
      namesWithCandidates: Object.values(result).filter((item) => item.candidates.length).length,
      attempted,
    }),
  );
}

async function discoverFlickr(reportPath, names) {
  if (!names.length || names.length > 10)
    throw new Error('Supply 1 to 10 dish names for a targeted Openverse pass.');
  const report = await read(reportPath).catch(() => ({ results: {} }));
  for (const dish of names) {
    if (Object.hasOwn(report.results, dish)) continue;
    const query = new URLSearchParams({
      q: dish,
      source: 'flickr',
      license: 'by,by-sa,cc0',
      mature: 'false',
      page_size: '4',
    });
    const index = await (await request('https://api.openverse.org/v1/images/?' + query)).json();
    const keys = words(dish);
    report.results[dish] = {
      candidates: index.results
        .flatMap((item) => {
          const match = /^https:\/\/www\.flickr\.com\/photos\/[\w@-]+\/(\d+)\/?$/.exec(
            item.foreign_landing_url,
          );
          const id = match?.[1];
          if (
            !id ||
            item.mature !== false ||
            !acceptable.test(item.license_url ?? '') ||
            !item.creator ||
            !new RegExp(
              '^https://live\\.staticflickr\\.com/\\d+/' + id + '_[a-z0-9]+(?:_[a-z0-9]+)?\\.jpg$',
            ).test(item.url)
          )
            return [];
          const title = words(item.title);
          const overlap = keys.filter((word) => title.includes(word)).length;
          if (!overlap) return [];
          return [
            {
              id,
              title: item.title,
              url: item.url,
              page: item.foreign_landing_url,
              creator: item.creator,
              licenseUrl: item.license_url,
              score: Math.round((100 * overlap) / keys.length),
            },
          ];
        })
        .sort((a, b) => b.score - a.score),
    };
    await save(reportPath, report);
    console.log(dish + ': ' + report.results[dish].candidates.length + ' Flickr candidates');
    await setTimeout(1100);
  }
}

async function verifiedFlickr(candidate) {
  if (
    !candidate ||
    !/^https:\/\/www\.flickr\.com\/photos\/[\w@-]+\/\d+\/?$/.test(candidate.page) ||
    !/^https:\/\/live\.staticflickr\.com\/\d+\/\d+_[a-z0-9]+(?:_[a-z0-9]+)?\.jpg$/.test(candidate.url) ||
    !acceptable.test(candidate.licenseUrl) ||
    !candidate.creator
  )
    return null;
  const response = await request(candidate.page);
  if (new URL(response.url).hostname !== 'www.flickr.com') return null;
  const page = await response.text();
  const image = /<meta property="og:image" content="([^"]+)"/i.exec(page)?.[1];
  const licenses = [...page.matchAll(/<a href="([^"]+)"[^>]+rel="license [^"]*" title="([^"]+)"/gi)];
  const license = licenses.find(
    ([, url]) =>
      url.replace(/\/deed\.[a-z-]+$/i, '').replace(/\/$/, '') === candidate.licenseUrl.replace(/\/$/, ''),
  );
  if (!license || image !== candidate.url) return null;
  return {
    title: candidate.title,
    thumbnailUrl: image,
    attribution: {
      kind: 'licensed',
      creator: candidate.creator,
      sourceUrl: candidate.page,
      license: license[2],
      licenseUrl: candidate.licenseUrl,
    },
  };
}

async function acquire(reportPath, approvalsPath) {
  const { results } = await read(reportPath);
  const approvals = await read(approvalsPath);
  const assets = await read(registry);
  await mkdir('public/food/commons', { recursive: true });
  if (approvals.some(({ provider }) => provider === 'flickr'))
    await mkdir('public/food/flickr', { recursive: true });
  const scratch = await mkdtemp(join(tmpdir(), 'messy-commons-'));
  try {
    for (const { dish, pageId, reviewedTitle, provider = 'commons' } of approvals) {
      if (provider !== 'commons' && provider !== 'flickr') throw new Error('Unsupported image provider');
      if (assets.some((asset) => asset.names.includes(dish))) continue;
      const found = results[dish]?.candidates.find(
        (item) => (provider === 'flickr' ? item.id : item.pageId) === pageId,
      );
      let approved;
      if (provider === 'flickr') {
        if (found?.title !== reviewedTitle)
          throw new Error('Reviewed Flickr title did not match for ' + dish);
        approved = await verifiedFlickr(found);
      } else {
        if (!found && !reviewedTitle) throw new Error('No reviewed candidate for ' + dish);
        // Revalidate live metadata and license. The report itself does not authorize redistribution.
        const pub = new URLSearchParams({
          action: 'query',
          format: 'json',
          formatversion: '2',
          pageids: String(pageId),
          prop: 'imageinfo',
          iiprop: 'url|mime|size|extmetadata',
          iiurlwidth: '480',
        });
        const live = await (await request(endpoint + '?' + pub)).json();
        const page = live.query?.pages?.[0] ?? {};
        if (reviewedTitle && page.title !== reviewedTitle)
          throw new Error('Reviewed file title changed for ' + dish);
        approved = candidate(page, dish, !!reviewedTitle);
      }
      if (!approved) throw new Error('Source or license evidence changed for ' + dish);
      const existing = assets.find((asset) => asset.pageId === pageId);
      if (existing) {
        existing.names.push(dish);
        await save(registry, assets);
        continue;
      }
      const download = await request(approved.thumbnailUrl);
      const input = Buffer.from(await download.arrayBuffer());
      if (input.length > 3_000_000) throw new Error('Thumbnail exceeds the size limit for ' + dish);
      const digest = hash(input);
      const identical = assets.find((asset) => asset.digest === digest);
      if (identical) {
        identical.names.push(dish);
        await save(registry, assets);
        continue;
      }
      const temp = join(scratch, 'source');
      await writeFile(temp, input);
      const stem = provider + '/' + digest.slice(0, 20);
      for (const [size, file] of [
        [420, stem + '.webp'],
        [144, stem + '-small.webp'],
      ]) {
        const convert = spawnSync(process.env.MESSY_FFMPEG || 'ffmpeg', [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-i',
          temp,
          '-frames:v',
          '1',
          '-vf',
          'scale=' + size + ':-2',
          '-c:v',
          'libwebp',
          '-quality',
          '79',
          'public/food/' + file,
        ]);
        if (convert.status !== 0)
          throw new Error('WebP conversion failed. Set MESSY_FFMPEG to a local ffmpeg executable.');
      }
      assets.push({
        names: [dish],
        file: stem + '.webp',
        thumbnail: stem + '-small.webp',
        pageId,
        digest,
        attribution: approved.attribution,
      });
      await save(registry, assets);
      console.log('Cached ' + dish + ' · ' + approved.title);
      await setTimeout(1000);
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

const [, , mode, report, approvals] = process.argv;
if (mode === 'discover' && report) await discover(report, approvals);
else if (mode === 'discover-flickr' && report) await discoverFlickr(report, process.argv.slice(4));
else if (mode === 'acquire' && report && approvals) await acquire(report, approvals);
else
  throw new Error(
    'Use discover REPORT.json [MENU.json], discover-flickr REPORT.json DISH..., or acquire REPORT.json APPROVALS.json.',
  );
