import { equivalents } from '../data/cofid.ts';
import { foods } from '../data/usda.ts';
export const nutrientKeys = ['kcal', 'protein', 'carbs', 'fat'] as const;
export type Nutrients = Record<(typeof nutrientKeys)[number], number | null>;
export const unknownNutrients: Nutrients = { kcal: null, protein: null, carbs: null, fat: null };

export interface NutritionEstimate {
  servingGrams: number | null;
  values: Nutrients;
  source: { name: string; url: string } | null;
  confidence: 'measured' | 'reference estimate' | 'recipe estimate' | 'unknown';
}

// Explicit approvals only. No stripping preparation words or splitting mixed menu lines.
const approved: Record<number, string[]> = {
  168106: ['Papad', 'Appalam', 'Papadam'],
  171284: ['Curd', 'Plain curd', 'Dahi'],
  172225: ['Buttermilk'],
  172688: ['Whole wheat bread', 'Whole-wheat bread'],
  167575: ['Ice Cream'],
  168878: ['Steam Rice', 'Steamed rice', 'Plain steamed rice'],
  167765: ['Cut Watermelon', 'Watermelon'],
  169926: ['Cut Papaya', 'Cut Pappya', 'Papaya'],
  173044: ['Guava'],
  173944: ['Banana'],
  173424: ['Boiled Egg', 'Hard boiled egg'],
  2707430: ['Sambar', 'Sambhar', 'Vegetable Sambhar', 'Veg Sambhar', 'Vegetable sambar', 'Veg sambar'],
  2708346: ['Plain idli', 'Idli', 'Idly', 'Plain idly'],
  2708347: ['Plain dosa'],
  2707713: ['Chapati', 'Chapathi', 'Roti', 'Phulka'],
  2707481: ['Veg Burger', 'Veggie burger'],
  2710067: ['Mix veg curry', 'Mixed vegetable curry'],
  2709792: ['Garden Green Salad', 'Green Salad (NI)'],
  2709128: ['Upma'],
  2707715: ['Paratha'],
  2708730: ['Samosa'],
  2706437: ['Chicken curry'],
  2707431: ['Lentil curry'],
  2705740: ['Paneer'],
};
const review: Record<string, number[]> = {
  lemonade: [2710570, 2710571],
  'hyderabadi murgh dum biryani': [2706538],
  'rawa veg upma': [2709128],
  'yellow dal': [2707431],
  'malabari paratha': [2707715],
  'tossed salad (ni)': [2709792],
};
const normalize = (v: string) => v.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
const index = new Map<string, number[]>();
export const references = foods.map(([id, version, name, kcal, protein, carbs, fat]) => {
  for (const label of [name, ...(approved[id] ?? [])]) {
    const key = normalize(label);
    index.set(key, [...new Set([...(index.get(key) ?? []), id])]);
  }
  const estimate: NutritionEstimate = {
    servingGrams: 100,
    confidence: 'reference estimate',
    values: { kcal, protein, carbs, fat },
    source: {
      name: 'USDA ' + version + ' · ' + name + ' · FDC ' + id,
      url: 'https://fdc.nal.usda.gov/food-details/' + id + '/nutrients',
    },
  };
  return { id, name, version, estimate };
});
if (new Set(references.map((r) => r.id)).size !== foods.length) throw Error('Duplicate USDA reference');
const direct = new Set([
  'papad',
  'whole wheat bread',
  'cut watermelon',
  'cut papaya',
  'guava',
  'banana',
  'boiled egg',
  'plain idli',
  'sambar',
  'vegetable sambhar',
  'veg sambhar',
]);
export const allReferences = [...references, ...equivalents];
export function matchNutrition(name: string, aliases: readonly string[] = []) {
  const labels = [name, ...aliases].map(normalize);
  const ids = new Set(labels.flatMap((label) => index.get(label) ?? []));
  const pending = labels.flatMap((label) => (Object.hasOwn(review, label) ? review[label]! : []));
  const uk = equivalents.filter((item) => labels.includes(normalize(item.label)));
  const candidates = [...references.filter((item) => ids.has(item.id) || pending.includes(item.id)), ...uk];
  // Image aliases can be broader than food equivalence. Do not fill modified preparations from them.
  const modified =
    !uk.some((item) => normalize(item.label) === labels[0]) &&
    !index.has(labels[0]!) &&
    /\b(fried|steamed|sweetened|unsweetened|vegetable|veg|chicken|raw|cooked|roasted|boiled|sugar|masala)\b|[,+/&]/.test(
      labels[0]!,
    );
  const kind = !candidates.length
    ? 'unknown'
    : modified || pending.length || ids.size + uk.length !== 1
      ? 'ambiguous'
      : direct.has(labels[0]!) || normalize(candidates[0]!.name) === labels[0]
        ? 'direct reference'
        : 'approved equivalent';
  return {
    kind,
    candidates,
    estimate: kind === 'unknown' || kind === 'ambiguous' ? undefined : candidates[0]?.estimate,
  };
}
export function estimateFor(name: string, aliases: readonly string[] = []): NutritionEstimate {
  return (
    matchNutrition(name, aliases).estimate ?? {
      servingGrams: null,
      values: unknownNutrients,
      source: null,
      confidence: 'unknown',
    }
  );
}

export function nutritionTotals(
  items: readonly { estimate: Pick<NutritionEstimate, 'values'>; portions: number }[],
) {
  const values = { ...unknownNutrients };
  const known = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  let missing = 0;
  for (const { estimate, portions } of items) {
    if (nutrientKeys.some((key) => estimate.values[key] === null)) missing++;
    for (const key of nutrientKeys) {
      const value = estimate.values[key];
      if (value !== null) known[key]++;
      if (value !== null) values[key] = (values[key] ?? 0) + value * portions;
    }
  }
  return { values, missing, known, count: items.length };
}
