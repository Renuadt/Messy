import { z } from 'zod';
import { nutrientKeys, unknownNutrients } from './nutrition.ts';
import type { NutritionEstimate } from './nutrition.ts';

const nutrient = z.number().nonnegative().nullable();
export const estimateSchema = z
  .strictObject({
    confidence: z.enum(['measured', 'reference estimate', 'recipe estimate', 'unknown']),
    servingGrams: z.number().positive().nullable(),
    source: z
      .strictObject({ name: z.string().trim().min(1), url: z.url({ protocol: /^https$/ }) })
      .nullable(),
    values: z.strictObject({ kcal: nutrient, protein: nutrient, carbs: nutrient, fat: nutrient }),
  })
  .refine((value) => {
    const hasValues = nutrientKeys.some((key) => value.values[key] !== null);
    return value.confidence === 'unknown' ? !hasValues : hasValues && !!value.source && !!value.servingGrams;
  }, 'Known nutrient values require a source and serving weight. Use blank values for unknown nutrition.');

export const recipeSchema = z
  .strictObject({
    cookedGrams: z.number().positive(),
    servingGrams: z.number().positive(),
    ingredients: z
      .array(
        z.strictObject({
          dishId: z.string().min(1),
          grams: z.number().positive(),
          ediblePercent: z.number().positive().max(100).optional(),
          state: z.enum(['raw', 'cooked', 'as supplied']).optional(),
        }),
      )
      .min(1)
      .max(50),
  })
  .refine((recipe) => recipe.servingGrams <= recipe.cookedGrams, 'Serving weight exceeds cooked yield')
  .refine(
    (recipe) => new Set(recipe.ingredients.map((item) => item.dishId)).size === recipe.ingredients.length,
    'Combine duplicate ingredients',
  );

export const recipeImport = z.strictObject({
  dishId: z.string().min(1),
  recipe: recipeSchema,
  source: z.strictObject({ name: z.string().trim().min(1), url: z.url({ protocol: /^https$/ }) }),
  portionNote: z.string().trim().min(1).max(240),
});
export type Recipe = z.infer<typeof recipeSchema>;

export function calculateRecipe(
  recipe: Recipe,
  lookup: (id: string) => NutritionEstimate | undefined,
  source: NonNullable<NutritionEstimate['source']>,
): NutritionEstimate {
  const values = { ...unknownNutrients };
  for (const key of nutrientKeys) {
    let sum = 0;
    let complete = true;
    for (const { dishId, grams, ediblePercent = 100, state } of recipe.ingredients) {
      const ingredient = lookup(dishId);
      const value = ingredient?.values[key];
      if (
        state &&
        state !== 'as supplied' &&
        !ingredient?.source?.name
          .toLowerCase()
          .split(/[^a-z]+/)
          .includes(state)
      )
        throw Error('Check ingredient preparation against the source.');
      if (!ingredient?.servingGrams || ingredient.confidence === 'recipe estimate' || value == null) {
        complete = false;
        break;
      }
      sum += (value * grams * (ediblePercent / 100)) / ingredient.servingGrams;
    }
    if (complete) values[key] = Math.round(((sum * recipe.servingGrams) / recipe.cookedGrams) * 10) / 10;
  }
  return {
    values,
    servingGrams: recipe.servingGrams,
    confidence: nutrientKeys.some((key) => values[key] !== null) ? 'recipe estimate' : 'unknown',
    source,
  };
}
