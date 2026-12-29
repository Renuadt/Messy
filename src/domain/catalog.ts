import { z } from 'zod';
import { diets } from './menu.ts';
import { estimateSchema, recipeSchema } from './nutrition-record.ts';

const name = z.string().trim().min(1).max(180);
export const catalogRecordSchema = z
  .strictObject({
    id: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100),
    name,
    aliases: z.array(name).max(30),
    diet: z.enum(diets),
    imageKey: name.optional(),
    portionNote: z.string().trim().max(240).optional(),
    estimate: estimateSchema,
    recipe: recipeSchema.optional(),
  })
  .refine(
    (item) =>
      item.recipe
        ? !item.recipe.ingredients.some((part) => part.dishId === item.id) &&
          (item.estimate.confidence === 'recipe estimate' || item.estimate.confidence === 'unknown')
        : item.estimate.confidence !== 'recipe estimate',
    'Recipe records must have ingredients, and cannot reference themselves',
  );
export type CatalogRecord = z.infer<typeof catalogRecordSchema>;

export function foodIdentity(value: string) {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function catalogMatches(catalog: readonly CatalogRecord[], nameToMatch: string) {
  const key = foodIdentity(nameToMatch);
  return catalog.filter((record) =>
    [record.name, ...record.aliases].some((value) => foodIdentity(value) === key),
  );
}

export function sameRecord(a: CatalogRecord, b: CatalogRecord) {
  return JSON.stringify(catalogRecordSchema.parse(a)) === JSON.stringify(catalogRecordSchema.parse(b));
}
