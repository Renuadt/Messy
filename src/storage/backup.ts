import { z } from 'zod';
import { diningSchema, diningKey } from './dining.ts';
import { preferencesSchema, preferencesKey } from './preferences.ts';

const format = z.strictObject({
  format: z.literal('messy-personal-v1'),
  preferences: preferencesSchema,
  dining: diningSchema,
});
export type PersonalBackup = z.infer<typeof format>;

export function readPersonalBackup(text: string) {
  if (text.length > 4_000_000) throw new Error('Choose a Messy backup under 4 MB.');
  return format.parse(JSON.parse(text.replace(/^\uFEFF/, '')));
}

function mergeEntries<T extends { id: string }>(local: T[], imported: T[]) {
  const records = new Map(local.map((item) => [item.id, item]));
  for (const item of imported) if (!records.has(item.id)) records.set(item.id, item);
  return [...records.values()];
}

export function mergePersonalBackup(current: PersonalBackup, incoming: PersonalBackup): PersonalBackup {
  return {
    format: 'messy-personal-v1',
    preferences: {
      favoriteIds: [...new Set([...current.preferences.favoriteIds, ...incoming.preferences.favoriteIds])],
      notes: mergeEntries(current.preferences.notes, incoming.preferences.notes),
    },
    dining: {
      plates: mergeEntries(current.dining.plates ?? [], incoming.dining.plates ?? []),
      foods: mergeEntries(current.dining.foods ?? [], incoming.dining.foods ?? []),
      servings: mergeEntries(current.dining.servings ?? [], incoming.dining.servings ?? []),
      profile: current.dining.profile ?? incoming.dining.profile,
      entries: mergeEntries(current.dining.entries, incoming.dining.entries),
      onboardingSeen: current.dining.onboardingSeen || incoming.dining.onboardingSeen,
    },
  };
}

export function savePersonalBackup(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  backup: PersonalBackup,
) {
  const checked = format.parse(backup);
  const previous = storage.getItem(preferencesKey);
  storage.setItem(preferencesKey, JSON.stringify(checked.preferences));
  try {
    storage.setItem(diningKey, JSON.stringify(checked.dining));
  } catch (error) {
    if (previous === null) storage.removeItem(preferencesKey);
    else storage.setItem(preferencesKey, previous);
    throw error;
  }
}
