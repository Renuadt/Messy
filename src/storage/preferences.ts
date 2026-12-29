import { z } from 'zod';

const noteSchema = z.strictObject({
  id: z.string().min(1),
  date: z.iso.date(),
  mealId: z.string().min(1),
  text: z.string().trim().min(1).max(120),
});

export const preferencesSchema = z.strictObject({
  favoriteIds: z.array(z.string()),
  notes: z.array(noteSchema),
});

export type PersonalNote = z.infer<typeof noteSchema>;
export type Preferences = z.infer<typeof preferencesSchema>;

export interface PreferencesStore {
  load(): Preferences;
  save(preferences: Preferences): boolean;
}

export const preferencesKey = 'messy.preferences.v1';
const empty = (): Preferences => ({ favoriteIds: [], notes: [] });

export function createPreferencesStore(
  getStorage: () => Pick<Storage, 'getItem' | 'setItem'>,
): PreferencesStore {
  return {
    load() {
      try {
        const raw = getStorage().getItem(preferencesKey);
        return raw ? preferencesSchema.parse(JSON.parse(raw)) : empty();
      } catch {
        return empty();
      }
    },
    save(preferences) {
      try {
        getStorage().setItem(preferencesKey, JSON.stringify(preferencesSchema.parse(preferences)));
        return true;
      } catch {
        return false;
      }
    },
  };
}
