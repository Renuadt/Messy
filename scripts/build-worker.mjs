import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = new URL('../dist/', import.meta.url);
const worker = await readFile(new URL('./service-worker.js', import.meta.url), 'utf8');
const names = (await readdir(dist, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => relative(fileURLToPath(dist), join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((name) => name !== 'sw.js')
  .sort();

if (!names.includes('index.html') || !names.includes('manifest.webmanifest') || !names.some((name) => name.startsWith('assets/'))) {
  throw new Error('Offline output requires the index, manifest, and built assets');
}

const hash = createHash('sha256').update(worker);
for (const name of names) {
  hash.update(JSON.stringify(name));
  const content = await readFile(new URL(name, dist));
  hash.update(String(content.length) + ':').update(content);
}
const version = hash.digest('hex').slice(0, 20);
const config = 'const BUILD = ' + JSON.stringify({ version, files: names }) + ';\n';
await writeFile(new URL('sw.js', dist), config + worker);
console.log('Offline build ' + version + ' · ' + names.length + ' local files');
