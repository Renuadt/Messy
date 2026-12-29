import { z } from 'zod';
import { catalogRecordSchema, foodIdentity } from '../domain/catalog.ts';
import type { CatalogRecord } from '../domain/catalog.ts';
import { parseSnapshot } from '../domain/menu-import.ts';
import type { MenuSnapshot } from '../domain/menu-import.ts';
import { loadHistoricalSample } from '../data/menu-repository.ts';
import { estimateFor } from '../domain/nutrition.ts';
import { dedicatedImages } from '../prototype/food-catalog.ts';

export const adminStorageKey = 'messy.admin.v1';
const shape = z.strictObject({
  revision: z.int().nonnegative(),
  catalog: z.array(catalogRecordSchema).max(3000),
  snapshots: z.array(z.unknown()),
});
export interface AdminState {
  revision: number;
  catalog: CatalogRecord[];
  snapshots: MenuSnapshot[];
}

export function readAdmin(raw: string | null): AdminState {
  if (raw === null) {
    const dishes = Object.entries(loadHistoricalSample().dishes);
    const names = new Set(dishes.map(([, dish]) => foodIdentity(dish.name)));
    const catalog = dishes.map(([id, dish]) => {
      const image = dedicatedImages.find((item) =>
        [item.name, ...item.aliases].some((name) => foodIdentity(name) === foodIdentity(dish.name)),
      );
      return {
        id,
        name: dish.name,
        diet: dish.diet,
        estimate: estimateFor(dish.name),
        imageKey: image?.name,
        aliases: image ? [image.name, ...image.aliases].filter((name) => !names.has(foodIdentity(name))) : [],
      };
    });
    return { revision: 0, catalog, snapshots: [] };
  }
  const state = shape.parse(JSON.parse(raw));
  if (new Set(state.catalog.map((item) => item.id)).size !== state.catalog.length)
    throw new Error('Duplicate catalog IDs in local storage.');
  return { ...state, snapshots: state.snapshots.map(parseSnapshot) };
}

export function loadAdmin() {
  return readAdmin(window.localStorage.getItem(adminStorageKey));
}

export function saveAdmin(state: AdminState) {
  if (loadAdmin().revision !== state.revision)
    throw new Error('Another tab made changes. Reload before saving.');
  const raw = JSON.stringify({ ...state, revision: state.revision + 1 });
  const checked = readAdmin(raw);
  window.localStorage.setItem(adminStorageKey, raw);
  return checked;
}
