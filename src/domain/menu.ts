import { z } from 'zod';
import { estimateSchema } from './nutrition-record.ts';

export const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const diets = ['vegetarian', 'egg', 'non-vegetarian', 'unknown'] as const;

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const label = z.string().trim().min(1);
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const amount = z.number().nonnegative();

const dish = z.strictObject({
  name: label,
  diet: z.enum(diets),
  estimate: estimateSchema.optional(),
  imageKey: label.optional(),
  nutrition: z
    .strictObject({
      servingGrams: z.number().positive(),
      energyKcal: amount.optional(),
      proteinGrams: amount.optional(),
      carbohydrateGrams: amount.optional(),
      fatGrams: amount.optional(),
    })
    .optional(),
  image: z
    .strictObject({
      src: z.string().trim().min(1),
      alt: label,
    })
    .optional(),
});

const meal = z
  .strictObject({
    id,
    label,
    startsAt: time,
    endsAt: time,
    reminderMinutesBefore: z.int().min(0).max(1440).optional(),
  })
  .refine((value) => value.startsAt !== value.endsAt, {
    path: ['endsAt'],
    message: 'Meal start and end must differ',
  });

const entry = z.strictObject({ dishId: id, category: label, highlighted: z.boolean() });
const day = z.record(id, z.array(entry));
const week = z.strictObject({
  mon: day,
  tue: day,
  wed: day,
  thu: day,
  fri: day,
  sat: day,
  sun: day,
});

const menuSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id,
    version: z.int().positive(),
    status: z.enum(['historical-sample', 'published']),
    campus: z.strictObject({ id, name: label }),
    diningHall: z.strictObject({ id, name: label }),
    timezone: z.literal('Asia/Kolkata'),
    validFrom: z.iso.date(),
    validThrough: z.iso.date(),
    meals: z.array(meal).min(1),
    dishes: z.record(id, dish),
    week,
    dates: z.record(z.iso.date(), day).optional(),
  })
  .superRefine((menu, ctx) => {
    if (menu.validFrom > menu.validThrough) {
      ctx.addIssue({ code: 'custom', path: ['validThrough'], message: 'End date precedes start date' });
    }
    const mealIds = new Set<string>();
    menu.meals.forEach(({ id: mealId }, index) => {
      if (mealIds.has(mealId)) {
        ctx.addIssue({ code: 'custom', path: ['meals', index, 'id'], message: 'Duplicate meal ID' });
      }
      mealIds.add(mealId);
    });
    for (const date of Object.keys(menu.dates ?? {})) {
      if (date < menu.validFrom || date > menu.validThrough) {
        ctx.addIssue({
          code: 'custom',
          path: ['dates', date],
          message: 'Date falls outside the effective range',
        });
      }
    }
    const schedules = [
      ...weekdays.map((day) => ['week', day, menu.week[day]] as const),
      ...Object.entries(menu.dates ?? {}).map(([date, slots]) => ['dates', date, slots] as const),
    ];
    for (const [schedule, day, slots] of schedules) {
      for (const [mealId, entries] of Object.entries(slots)) {
        if (!mealIds.has(mealId)) {
          ctx.addIssue({ code: 'custom', path: [schedule, day, mealId], message: 'Unknown meal ID' });
        }
        entries.forEach(({ dishId }, index) => {
          if (!Object.hasOwn(menu.dishes, dishId)) {
            ctx.addIssue({
              code: 'custom',
              path: [schedule, day, mealId, index, 'dishId'],
              message: 'Unknown dish ID',
            });
          }
        });
      }
    }
  });

export type Menu = z.infer<typeof menuSchema>;
export type Diet = z.infer<typeof dish>['diet'];
export type Meal = Menu['meals'][number];
export type MenuEntry = z.infer<typeof entry>;

export function parseMenu(input: unknown): Menu {
  return menuSchema.parse(input);
}
