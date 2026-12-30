// Public Health England, CoFID 2021, sheet 1.3 Proximates, per 100 g.
// Contains public sector information licensed under the Open Government Licence v3.0.
// Available carbohydrate (monosaccharide equivalents) is omitted from USDA-style totals.
import type { NutritionEstimate } from '../domain/nutrition.ts';
export const cofid = [
  ['19-565', 'Chicken korma', 'Curry, chicken korma, homemade', 127, 14.6, 5.1],
  ['11-1081', 'Gulab jamun', 'Gulab jamen/jambu, homemade', 273, 6.5, 6.6],
] as const;
export const equivalents = cofid.map(([id, label, name, kcal, protein, fat]) => {
  const estimate: NutritionEstimate = {
    servingGrams: 100,
    confidence: 'reference estimate',
    values: { kcal, protein, fat, carbs: null },
    source: {
      name: 'PHE CoFID 2021 · ' + id + ' · ' + name + ' · carbs excluded (different basis)',
      url: 'https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid#' + id,
    },
  };
  return { id, label, name, estimate };
});
