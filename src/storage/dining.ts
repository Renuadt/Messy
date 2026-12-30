import { z } from 'zod';
import { estimateSchema } from '../domain/nutrition-record.ts';

import { privateFood, measureSchema, personalLabel } from '../domain/servings.ts';
const goal = z.number().positive().max(10000).optional();
const profile = z.object({
  name: z.string().trim().max(40).optional(),
  diet: z.enum(['any', 'vegetarian', 'egg']),
  avoid: z.string().max(200),
  foods: z.string().max(200),
  interest: z.enum(['variety', 'familiar', 'fitness', 'none']),
  walk: z.number().int().min(0).max(120).optional(),
  buffer: z.number().int().min(0).max(60).optional(),
  goals: z.object({ kcal: goal, protein: goal, carbs: goal, fat: goal }),
});
const entry = z.object({
  plateId: z.string().min(1).optional(),
  id: z.string(),
  dishId: z.string(),
  name: z.string(),
  date: z.iso.date(),
  meal: z.string(),
  portions: z.number().positive().max(100000),
  estimate: estimateSchema.or(personalLabel),
  note: z.string().max(240),
  rating: z.int().min(1).max(5).nullable(),
});
export const savedPlate = z.strictObject({
  id: z.string().min(1),
  date: z.iso.date(),
  meal: z.string().min(1),
  lines: z
    .array(
      z.strictObject({
        dishId: z.string().min(1),
        name: z.string().min(1),
        portions: z.number().positive().max(100000),
        basis: z.number().positive().nullable(),
      }),
    )
    .min(1)
    .max(200),
});
export type SavedPlate = z.infer<typeof savedPlate>;
export const diningSchema = z.object({
  plates: z.array(savedPlate).optional(),
  profile: profile.nullable(),
  foods: z
    .array(privateFood)
    .refine((items) => new Set(items.map((f) => f.id)).size === items.length)
    .optional(),
  servings: z
    .array(
      z
        .strictObject({
          id: z.string().min(1),
          measure: measureSchema,
          amount: z.number().positive().max(10000),
        })
        .refine((s) => s.measure.grams * s.amount <= 10000),
    )
    .optional(),
  entries: z.array(entry),
  onboardingSeen: z.boolean(),
});
export type Profile = z.infer<typeof profile>;
export type DiaryEntry = z.infer<typeof entry>;
export type Dining = z.infer<typeof diningSchema>;
export const emptyProfile: Profile = { diet: 'any', avoid: '', foods: '', interest: 'none', goals: {} };

export const diningKey = 'messy.dining.v1';

export function createDiningStore(getStorage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  return {
    load(): Dining {
      try {
        const raw = getStorage().getItem(diningKey);
        if (raw) return diningSchema.parse(JSON.parse(raw));
      } catch {
        // An unavailable or unreadable store starts a session without personal data.
      }
      return { profile: null, entries: [], onboardingSeen: false };
    },
    save(state: Dining): boolean {
      try {
        getStorage().setItem(diningKey, JSON.stringify(diningSchema.parse(state)));
        return true;
      } catch {
        return false;
      }
    },
  };
}
