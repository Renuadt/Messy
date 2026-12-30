import { z } from 'zod';
import { estimateFor, nutritionTotals } from './nutrition.ts';
import type { Dining, DiaryEntry } from '../storage/dining.ts';
import type { Menu } from './menu.ts';
import type { Preferences } from '../storage/preferences.ts';
import { mealsOnDate } from './schedule.ts';

export const measureSchema = z
  .strictObject({
    unit: z.enum(['g', 'piece', 'cup', 'bowl']),
    grams: z.number().min(0.1).max(10000),
  })
  .refine((m) => m.unit !== 'g' || m.grams === 1);
export type Measure = z.infer<typeof measureSchema>;
export function portionRatio(amount: number, measure: Measure, basis: number) {
  const grams = measureSchema.parse(measure).grams * amount;
  if (!Number.isFinite(grams) || grams <= 0 || grams > 10000 || !Number.isFinite(basis) || basis <= 0)
    throw Error('Check portion and gram weight.');
  return grams / basis;
}
export const personalLabel = z.strictObject({
  confidence: z.literal('personal label'),
  source: z.null(),
  servingGrams: z.number().min(0.1).max(10000),
  values: z.strictObject({
    kcal: z.number().nonnegative().max(100000),
    protein: macro(),
    carbs: macro(),
    fat: macro(),
  }),
});
function macro() {
  return z.number().nonnegative().max(10000).nullable();
}
export const privateFood = z.strictObject({
  id: z.string().regex(/^private:[\w-]+$/),
  name: z.string().trim().min(1).max(100),
  estimate: personalLabel,
});
export type PrivateFood = z.infer<typeof privateFood>;
export function outsideEntry(food: PrivateFood, date: string, portions: number, id: string): DiaryEntry {
  return {
    id,
    dishId: food.id,
    date,
    meal: 'outside food',
    name: food.name,
    estimate: structuredClone(food.estimate),
    portions,
    note: '',
    rating: null,
  };
}
export function nutritionContext(
  menu: Menu,
  menuDate: string,
  diaryDate: string,
  state: Dining,
  preferences: Preferences,
  plate: Parameters<typeof nutritionTotals>[0],
) {
  const entries = state.entries.filter((item) => item.date === diaryDate);
  const slots = mealsOnDate(menu, menuDate);
  const available = [...new Set(slots.flatMap((s) => s.entries.map((e) => e.dishId)))].map((id) => {
    const dish = menu.dishes[id]!;
    return {
      id,
      ...dish,
      estimate: dish.estimate ?? estimateFor(menu.status === 'historical-sample' ? dish.name : ''),
    };
  });
  return {
    menuDate,
    diaryDate,
    slots,
    dishes: available,
    preferences,
    profile: state.profile,
    goals: state.profile?.goals,
    intake: nutritionTotals(entries),
    projected: nutritionTotals(plate),
    servings: state.servings ?? [],
    history: state.entries.filter((e) => e.rating !== null),
    confidence: entries.map((e) => ({ id: e.id, confidence: e.estimate.confidence })),
  };
}
