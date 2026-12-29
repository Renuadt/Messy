import { z } from 'zod';

const goal = z.number().positive().max(10000).optional();
const profile = z.object({
  diet: z.enum(['any', 'vegetarian', 'egg']),
  avoid: z.string().max(200),
  foods: z.string().max(200),
  interest: z.enum(['variety', 'familiar', 'fitness', 'none']),
  goals: z.object({ kcal: goal, protein: goal, carbs: goal, fat: goal }),
});
const estimate = z.object({
  servingGrams: z.number().positive().nullable(),
  values: z.object({
    kcal: z.number().nonnegative().nullable(),
    protein: z.number().nonnegative().nullable(),
    carbs: z.number().nonnegative().nullable(),
    fat: z.number().nonnegative().nullable(),
  }),
  source: z.object({ name: z.string(), url: z.url({ protocol: /^https$/ }) }).nullable(),
  confidence: z.enum(['reference estimate', 'unknown']),
});
const entry = z.object({
  id: z.string(),
  dishId: z.string(),
  name: z.string(),
  date: z.iso.date(),
  meal: z.string(),
  portions: z.number().min(0.5).max(6).multipleOf(0.5),
  estimate,
  note: z.string().max(240),
  rating: z.int().min(1).max(5).nullable(),
});
const dining = z.object({
  profile: profile.nullable(),
  entries: z.array(entry),
  onboardingSeen: z.boolean(),
});
export type Profile = z.infer<typeof profile>;
export type DiaryEntry = z.infer<typeof entry>;
export type Dining = z.infer<typeof dining>;
export const emptyProfile: Profile = { diet: 'any', avoid: '', foods: '', interest: 'none', goals: {} };

export function createDiningStore(getStorage: () => Pick<Storage, 'getItem' | 'setItem'>) {
  return {
    load(): Dining {
      try {
        const raw = getStorage().getItem('messy.dining.v1');
        if (raw) return dining.parse(JSON.parse(raw));
      } catch {
        // An unavailable or unreadable store starts a session without personal data.
      }
      return { profile: null, entries: [], onboardingSeen: false };
    },
    save(state: Dining): boolean {
      try {
        getStorage().setItem('messy.dining.v1', JSON.stringify(dining.parse(state)));
        return true;
      } catch {
        return false;
      }
    },
  };
}
