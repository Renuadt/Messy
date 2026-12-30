import commons from '../data/commons-images.json' with { type: 'json' };

type Attribution =
  | { kind: 'original' }
  | { kind: 'licensed'; creator: string; sourceUrl: string; license: string; licenseUrl: string };

interface Asset {
  file: string;
  thumbnail?: string;
  names: readonly string[];
  attribution: Attribution;
  category?: { label: string; keywords: readonly string[] };
}

// Bundle licensed files locally for offline use. Record the original source and license here.
const assets: Asset[] = [
  {
    file: 'steam-rice.webp',
    thumbnail: 'steam-rice-small.webp',
    names: ['Steam Rice', 'Steamed rice'],
    attribution: {
      kind: 'licensed',
      creator: 'Ananth Pattabiraman',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cooked_Rice.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
  },
  {
    file: 'plain-curd.webp',
    thumbnail: 'plain-curd-small.webp',
    names: ['Curd'],
    attribution: {
      kind: 'licensed',
      creator: 'Alabama Extension · Janet Guynn',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Plain_Yogurt.jpg',
      license: 'CC0 1.0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    },
  },
  {
    file: 'chicken.webp',
    thumbnail: 'chicken-small.webp',
    names: ['Hyderabadi Murgh dum Biryani', 'Chicken Biryani', 'Chicken Dum Biryani'],
    attribution: { kind: 'original' },
  },
  {
    file: 'paneer.webp',
    thumbnail: 'paneer-small.webp',
    names: ['Veg. Paneer Biryani', 'Paneer Biryani'],
    attribution: { kind: 'original' },
  },
  {
    file: 'uttapam.webp',
    thumbnail: 'uttapam-small.webp',
    names: ['Onion Utthapam'],
    category: { label: 'Uttapam', keywords: ['uttapam'] },
    attribution: { kind: 'original' },
  },
  {
    file: 'beet.webp',
    thumbnail: 'beet-small.webp',
    names: ['Beetroot Poriyal'],
    attribution: { kind: 'original' },
  },
  {
    file: 'raita.webp',
    thumbnail: 'raita-small.webp',
    names: ['Veg Raitha + Pickle', 'Vegetable Raita'],
    category: { label: 'Raita', keywords: ['raita'] },
    attribution: { kind: 'original' },
  },
  {
    file: 'muffin.webp',
    thumbnail: 'muffin-small.webp',
    names: ['Muffin(Eggless)', 'Eggless Muffin'],
    category: { label: 'Muffin', keywords: ['muffin', 'muffins'] },
    attribution: { kind: 'original' },
  },
  {
    file: 'gobi.webp',
    thumbnail: 'gobi-small.webp',
    names: ['Gobi Matar'],
    attribution: { kind: 'original' },
  },
  {
    file: 'dal.webp',
    thumbnail: 'dal-small.webp',
    names: ['Yellow Dal'],
    category: { label: 'Dal', keywords: ['dal'] },
    attribution: { kind: 'original' },
  },
];

const spellings: Record<string, string> = {
  utthapam: 'uttapam',
  uthappam: 'uttapam',
  uttappam: 'uttapam',
  raitha: 'raita',
  daal: 'dal',
  dhal: 'dal',
  sambhar: 'sambar',
  sambaar: 'sambar',
  chapathi: 'chapati',
  chapatti: 'chapati',
  idly: 'idli',
  pappya: 'papaya',
  pickel: 'pickle',
  pikcle: 'pickle',
  pulav: 'pulao',
  pulaav: 'pulao',
  wada: 'vada',
  cooffee: 'coffee',
};

export function normalizeDishName(name: string) {
  return name
    .replace(/\((?:ni|si|for veg)\)/gi, ' ')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) => (Object.hasOwn(spellings, word) ? spellings[word] : word))
    .join(' ');
}

const acquiredAssets: Asset[] = commons.map(({ names, file, thumbnail, attribution }) => ({
  names,
  file,
  thumbnail,
  attribution: { ...attribution, kind: 'licensed' },
}));

const dedicated = new Map(
  [...acquiredAssets, ...assets].flatMap((asset) =>
    asset.names.map((name) => [normalizeDishName(name), asset] as const),
  ),
);

// The first matching family wins for multi-part menu descriptions.
const families: [string, string, string[]][] = [
  ['Plain idli', 'Idli', ['idli']],
  ['Upma', 'Upma', ['upma']],
  ['Chapati', 'Flatbread', ['chapati', 'phulka']],
  ['Aloo Paratha (NI)', 'Paratha', ['paratha']],
  ['Sambar', 'Sambar', ['sambar']],
  ['Tomato Rasam', 'Rasam', ['rasam']],
  ['Tomato Chutney', 'Chutney', ['chutney']],
  ['Mango pickle', 'Pickle', ['pickle']],
  ['Papad', 'Papad', ['appalam', 'papad']],
  ['Green Salad (NI)', 'Salad', ['salad']],
  ['Mix Veg Pulao', 'Pulao', ['pulao']],
  ['Tamarind Rice', 'Seasoned rice', ['curry leaf rice']],
  ['Kadhai Paneer (for Veg)', 'Paneer curry', ['paneer', 'methi chaman']],
  ['Chicken curry', 'Chicken curry', ['chicken curry', 'kodi curry', 'murgh', 'kodi']],
  ['Aloo Bonda', 'Fried snacks', ['bonda', 'punugulu']],
  ['Yellow Dal', 'Dal', ['pappu', 'chanadal', 'masoor', 'musoor']],
  ['Beetroot Poriyal', 'Poriyal', ['poriyal']],
  [
    'Vegetable curry',
    'Vegetable curry',
    ['mix veg curry', 'vegetable korma', 'veg korma', 'lauki', 'vegetable kurma'],
  ],
  ['Bhindi Masala', 'Vegetable fry', ['vepudu']],
  ['Masala chai', 'Tea', ['tea coffee milk']],
];
const categoryPhotos = families.map(([key, label, terms]) => ({
  asset: dedicated.get(normalizeDishName(key)),
  label,
  terms,
}));

export function resolveFoodImage(name: string) {
  const normalized = normalizeDishName(name);
  const exact = dedicated.get(normalized);
  if (exact) return { asset: exact, category: undefined };
  const family = categoryPhotos.find(
    ({ asset, terms }) => asset && terms.some((term) => (' ' + normalized + ' ').includes(' ' + term + ' ')),
  );
  if (family?.asset) return { asset: family.asset, category: family.label };
  const words = normalized.split(' ');
  const match = assets.find((asset) => asset.category?.keywords.some((word) => words.includes(word)));
  return match ? { asset: match, category: match.category?.label } : undefined;
}

export const foodCredits = [...assets, ...acquiredAssets].flatMap(({ names, attribution }) =>
  attribution.kind === 'licensed' ? [{ name: names[0], ...attribution }] : [],
);

export const dedicatedImages = [...assets, ...acquiredAssets].map((asset) => ({
  name: asset.names[0]!,
  aliases: [...asset.names.slice(1)],
}));
