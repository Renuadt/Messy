export const nutrientKeys = ['kcal', 'protein', 'carbs', 'fat'] as const;
export type Nutrients = Record<(typeof nutrientKeys)[number], number | null>;
export const unknownNutrients: Nutrients = { kcal: null, protein: null, carbs: null, fat: null };

export interface NutritionEstimate {
  servingGrams: number | null;
  values: Nutrients;
  source: { name: string; url: string } | null;
  confidence: 'measured' | 'reference estimate' | 'recipe estimate' | 'unknown';
}

const pilot: Record<string, { id: number; values: Nutrients; basis?: string }> = {
  Papad: {
    id: 168106,
    basis: 'papad, preparation unspecified',
    values: { kcal: 371, protein: 25.56, carbs: 59.87, fat: 3.25 },
  },
  Appalam: {
    id: 168106,
    basis: 'plain papad proxy, frying oil excluded',
    values: { kcal: 371, protein: 25.56, carbs: 59.87, fat: 3.25 },
  },
  Curd: {
    id: 171284,
    basis: 'plain whole-milk yogurt',
    values: { kcal: 61, protein: 3.47, carbs: 4.66, fat: 3.25 },
  },
  Buttermilk: {
    id: 172225,
    basis: 'whole buttermilk, undiluted',
    values: { kcal: 62, protein: 3.21, carbs: 4.88, fat: 3.31 },
  },
  'Whole wheat bread': {
    id: 172688,
    basis: 'commercial whole-wheat bread',
    values: { kcal: 252, protein: 12.45, carbs: 42.71, fat: 3.5 },
  },
  'Ice Cream': {
    id: 167575,
    basis: 'regular vanilla ice cream proxy',
    values: { kcal: 207, protein: 3.5, carbs: 23.6, fat: 11 },
  },
  'Steam Rice': { id: 168878, values: { kcal: 130, protein: 2.7, carbs: 28.2, fat: 0.3 } },
  'Cut Watermelon': { id: 167765, values: { kcal: 30, protein: 0.6, carbs: 7.6, fat: 0.2 } },
  'Cut Papaya': { id: 169926, values: { kcal: 43, protein: 0.5, carbs: 10.8, fat: 0.3 } },
  'Cut Pappya': { id: 169926, values: { kcal: 43, protein: 0.5, carbs: 10.8, fat: 0.3 } },
  Guava: { id: 173044, values: { kcal: 68, protein: 2.6, carbs: 14.3, fat: 1 } },
  Banana: { id: 173944, values: { kcal: 89, protein: 1.1, carbs: 22.8, fat: 0.3 } },
  'Boiled Egg': { id: 173424, values: { kcal: 155, protein: 12.6, carbs: 1.1, fat: 10.6 } },
};

export function estimateFor(name: string): NutritionEstimate {
  const key = Object.keys(pilot).find(
    (item) => item.toLowerCase() === name.trim().replace(/\s+/g, ' ').toLowerCase(),
  );
  const reference = key ? pilot[key] : undefined;
  return reference
    ? {
        servingGrams: 100,
        values: reference.values,
        source: {
          name: 'USDA FoodData Central, SR Legacy' + (reference.basis ? ' · ' + reference.basis : ''),
          url: 'https://fdc.nal.usda.gov/food-details/' + reference.id + '/nutrients',
        },
        confidence: 'reference estimate',
      }
    : { servingGrams: null, values: unknownNutrients, source: null, confidence: 'unknown' };
}

export function nutritionTotals(items: readonly { estimate: NutritionEstimate; portions: number }[]) {
  const values = { ...unknownNutrients };
  let missing = 0;
  for (const { estimate, portions } of items) {
    if (nutrientKeys.some((key) => estimate.values[key] === null)) missing++;
    for (const key of nutrientKeys) {
      const value = estimate.values[key];
      if (value !== null) values[key] = (values[key] ?? 0) + value * portions;
    }
  }
  return { values, missing };
}
