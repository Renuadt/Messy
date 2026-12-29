import { z } from 'zod';
import { parseMenu, weekdays } from './menu.ts';
import type { Menu } from './menu.ts';
import { foodIdentity, catalogRecordSchema, sameRecord } from './catalog.ts';
import type { CatalogRecord } from './catalog.ts';
import { unknownNutrients } from './nutrition.ts';
import { calculateRecipe } from './nutrition-record.ts';

export interface ImportRow {
  when: string;
  meal: string;
  name: string;
  category: string;
  highlighted: boolean;
  catalogId?: string;
  incomingId?: string;
}

export interface MenuDraft {
  campus: Menu['campus'];
  diningHall: Menu['diningHall'];
  validFrom: string;
  validThrough: string;
  meals: Menu['meals'];
  rows: ImportRow[];
  notices?: Menu['notices'];
  timeOverrides?: Menu['timeOverrides'];
  incoming: CatalogRecord[];
}
export interface MenuExtractionAdapter {
  extract(source: { kind: 'photo' | 'pdf'; file: File }): Promise<{ draft: MenuDraft; warnings: string[] }>;
}
export interface MenuSnapshot {
  format: 'messy-menu-v1';
  menu: Menu;
  catalog: CatalogRecord[];
}
export const emptyDraft: MenuDraft = {
  campus: { id: 'srm-university-ap', name: 'SRM University–AP' },
  diningHall: { id: '', name: '' },
  validFrom: '',
  validThrough: '',
  meals: [],
  rows: [],
  incoming: [],
};
export const dateFormat = z.iso.date();
export const unknownEstimate = {
  servingGrams: null,
  values: unknownNutrients,
  source: null,
  confidence: 'unknown',
} as const;
export const csvHeaders = [
  'campus_id',
  'campus_name',
  'hall_id',
  'hall_name',
  'valid_from',
  'valid_through',
  'day',
  'meal_id',
  'meal_name',
  'starts_at',
  'ends_at',
  'dish_name',
  'category',
  'highlighted',
] as const;

export function parseCsv(text: string) {
  const records: string[][] = [];
  let row: string[] = [],
    value = '',
    state: 'plain' | 'quoted' | 'closed' = 'plain';
  function endField() {
    row.push(value.trim());
    value = '';
    state = 'plain';
  }
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (state === 'quoted') {
      if (char === '"' && text[index + 1] === '"') {
        value += char;
        index++;
      } else if (char === '"') state = 'closed';
      else value += char;
      continue;
    }
    if (char === ',') endField();
    else if (char === '\r' || char === '\n') {
      if (char === '\r' && text[index + 1] === '\n') index++;
      endField();
      if (row.some(Boolean)) records.push(row);
      row = [];
    } else if (state === 'closed') throw new Error('Unexpected character after a closing CSV quote.');
    else if (char === '"') {
      if (value) throw new Error('Unexpected quote in CSV field.');
      state = 'quoted';
    } else value += char;
  }
  if (state === 'quoted') throw new Error('Unclosed CSV quote.');
  endField();
  if (row.some(Boolean)) records.push(row);
  return records;
}

function csvDraft(text: string): MenuDraft {
  const [header, ...rows] = parseCsv(text);
  if (!header || header.length !== csvHeaders.length || csvHeaders.some((name) => !header.includes(name))) {
    throw new Error('Use the CSV template headers.');
  }
  if (!rows.length || rows.length > 2500) throw new Error('Include 1 to 2,500 menu rows.');
  const draft = structuredClone(emptyDraft);
  for (const [index, row] of rows.entries()) {
    if (row.length !== header.length) throw new Error('Wrong number of fields in CSV record ' + (index + 2));
    const read = (key: (typeof csvHeaders)[number]) => row[header.indexOf(key)]!;
    const schedule = {
      campus: { id: read('campus_id'), name: read('campus_name') },
      diningHall: { id: read('hall_id'), name: read('hall_name') },
      validFrom: read('valid_from'),
      validThrough: read('valid_through'),
    };
    if (!index) Object.assign(draft, schedule);
    else if (
      JSON.stringify(schedule) !==
      JSON.stringify({
        campus: draft.campus,
        diningHall: draft.diningHall,
        validFrom: draft.validFrom,
        validThrough: draft.validThrough,
      })
    )
      throw new Error('Location and effective dates must agree on every CSV record.');
    const meal = {
      id: read('meal_id'),
      label: read('meal_name'),
      startsAt: read('starts_at'),
      endsAt: read('ends_at'),
    };
    if (meal.id || meal.label || meal.startsAt || meal.endsAt) {
      const previous = draft.meals.find((item) => item.id === meal.id);
      if (previous && JSON.stringify(previous) !== JSON.stringify(meal))
        throw new Error('Conflicting times or names for ' + meal.id);
      if (!previous) draft.meals.push(meal);
    }
    const flag = read('highlighted').toLowerCase();
    if (!['', 'true', 'false'].includes(flag))
      throw new Error('Use true, false or blank on CSV record ' + (index + 2));
    draft.rows.push({
      when: read('day').toLowerCase(),
      meal: meal.id,
      name: read('dish_name'),
      category: read('category'),
      highlighted: flag === 'true',
    });
  }
  return draft;
}

export function parseSnapshot(input: unknown): MenuSnapshot {
  const envelope = z
    .strictObject({
      format: z.literal('messy-menu-v1'),
      menu: z.unknown(),
      catalog: z.array(catalogRecordSchema).max(3000),
    })
    .parse(input);
  const menu = parseMenu(envelope.menu);
  const catalog = new Map(envelope.catalog.map((item) => [item.id, item]));
  if (catalog.size !== envelope.catalog.length) throw new Error('Duplicate catalog ID.');
  for (const [id, dish] of Object.entries(menu.dishes)) {
    const record = catalog.get(id);
    if (
      !record ||
      dish.name !== record.name ||
      dish.diet !== record.diet ||
      dish.imageKey !== record.imageKey ||
      JSON.stringify(dish.estimate) !== JSON.stringify(record.estimate)
    )
      throw new Error('Dish data and catalog entry disagree for ' + id);
  }
  for (const record of catalog.values()) {
    if (!record.recipe) continue;
    if (
      !record.estimate.source ||
      record.recipe.ingredients.some((item) => {
        const source = catalog.get(item.dishId)?.estimate;
        return !source || !['reference estimate', 'measured'].includes(source.confidence);
      })
    )
      throw new Error('Review the source and ingredient references for ' + record.name);
    const calculated = calculateRecipe(
      record.recipe,
      (id) => catalog.get(id)?.estimate,
      record.estimate.source,
    );
    if (
      record.estimate.servingGrams !== calculated.servingGrams ||
      record.estimate.confidence !== calculated.confidence ||
      JSON.stringify(record.estimate.values) !== JSON.stringify(calculated.values)
    ) {
      throw new Error(
        'Recalculate and save the recipe for ' + record.name + ' before accepting this version.',
      );
    }
  }
  return { ...envelope, menu };
}

export function snapshotDraft(snapshot: MenuSnapshot): MenuDraft {
  const { campus, diningHall, validFrom, validThrough, meals, week, dates, dishes } = snapshot.menu;
  const rows: ImportRow[] = [];
  for (const [when, slots] of [...Object.entries(week), ...Object.entries(dates ?? {})]) {
    const items = Object.entries(slots).flatMap(([meal, entries]) =>
      entries.map((entry) => ({
        when,
        meal,
        name: dishes[entry.dishId]!.name,
        category: entry.category,
        highlighted: entry.highlighted,
        incomingId: entry.dishId,
      })),
    );
    rows.push(...items);
    if (
      !items.length &&
      dateFormat.safeParse(when).success &&
      snapshot.menu.notices?.[when]?.kind !== 'closure'
    )
      rows.push({ when, meal: '', name: '', category: '', highlighted: false });
  }
  return {
    campus,
    diningHall,
    validFrom,
    validThrough,
    meals,
    rows,
    incoming: snapshot.catalog,
    notices: snapshot.menu.notices,
    timeOverrides: snapshot.menu.timeOverrides,
  };
}

export function readMenuFile(filename: string, body: string): MenuDraft {
  if (body.length > 1_000_000) throw new Error('Menu files must be under 1 MB.');
  const text = body.replace(/^\uFEFF/, '');
  if (/\.csv$/i.test(filename)) return csvDraft(text);
  if (/\.json$/i.test(filename)) {
    const input: unknown = JSON.parse(text);
    if (input && typeof input === 'object' && 'format' in input) return snapshotDraft(parseSnapshot(input));
    const menu = parseMenu(input);
    const catalog = Object.entries(menu.dishes).map(([id, dish]) => {
      if (dish.nutrition || dish.image)
        throw new Error('Legacy nutrition or image data needs attribution. Use a Messy snapshot or CSV.');
      return {
        id,
        name: dish.name,
        diet: dish.diet,
        imageKey: dish.imageKey,
        aliases: [],
        estimate: dish.estimate ?? unknownEstimate,
      };
    });
    return snapshotDraft({ format: 'messy-menu-v1', menu, catalog });
  }
  throw new Error('Choose a CSV or JSON menu.');
}

export function rowResolver(catalog: readonly CatalogRecord[], incoming: readonly CatalogRecord[]) {
  const byId = new Map(catalog.map((record) => [record.id, record]));
  const byName = new Map<string, CatalogRecord | null>();
  const incomingMatches = new Map(
    incoming.map((record) => {
      const local = byId.get(record.id);
      return [record.id, local && sameRecord(local, record) ? local : undefined] as const;
    }),
  );
  for (const record of catalog) {
    for (const name of [record.name, ...record.aliases]) {
      const key = foodIdentity(name);
      const existing = byName.get(key);
      byName.set(key, existing === undefined || existing === record ? record : null);
    }
  }
  return (row: ImportRow) => {
    if (row.catalogId) return byId.get(row.catalogId);
    if (row.incomingId && incomingMatches.has(row.incomingId)) return incomingMatches.get(row.incomingId);
    return byName.get(foodIdentity(row.name)) ?? undefined;
  };
}

export function resolveRow(
  row: ImportRow,
  catalog: readonly CatalogRecord[],
  incoming: readonly CatalogRecord[],
) {
  return rowResolver(catalog, incoming)(row);
}

export function sameLocation(a: Pick<Menu, 'campus' | 'diningHall'>, b: Pick<Menu, 'campus' | 'diningHall'>) {
  return a.campus.id === b.campus.id && a.diningHall.id === b.diningHall.id;
}

export function makeSnapshot(
  draft: MenuDraft,
  catalog: readonly CatalogRecord[],
  history: readonly MenuSnapshot[],
) {
  if ((!draft.rows.length && !Object.keys(draft.notices ?? {}).length) || draft.rows.length > 2500)
    throw new Error('Include 1 to 2,500 menu rows.');
  const week: Menu['week'] = { mon: {}, tue: {}, wed: {}, thu: {}, fri: {}, sat: {}, sun: {} };
  const dates: NonNullable<Menu['dates']> = {};
  const used = new Map<string, CatalogRecord>();
  const resolve = rowResolver(catalog, draft.incoming);
  const closed = new Set<string>();
  for (const [index, row] of draft.rows.entries()) {
    const problem = (message: string) => new Error('Row ' + (index + 1) + ' · ' + message);
    const weekday = weekdays.find((day) => day === row.when);
    if (!weekday && !dateFormat.safeParse(row.when).success) throw problem('Use mon–sun or YYYY-MM-DD.');
    const schedule = weekday ? week[weekday] : (dates[row.when] ??= Object.create(null));
    if (!weekday && !row.meal && !row.name && !row.category) {
      if (closed.has(row.when) || Object.keys(schedule).length)
        throw problem('Duplicate or conflicting closed date.');
      closed.add(row.when);
      continue;
    }
    if (closed.has(row.when)) throw problem('A closed date cannot list dishes.');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.meal) || !draft.meals.some((meal) => meal.id === row.meal))
      throw problem('Choose a defined meal.');
    if (!row.name.trim() || !row.category.trim()) throw problem('Dish name and category are required.');
    const record = resolve(row);
    if (!record) throw problem('Review the catalog match for ' + row.name + '.');
    if (!Object.hasOwn(schedule, row.meal)) schedule[row.meal] = [];
    if (schedule[row.meal]!.some((item) => item.dishId === record.id))
      throw problem('Duplicate dish in this meal.');
    schedule[row.meal]!.push({ dishId: record.id, category: row.category, highlighted: row.highlighted });
    used.set(record.id, record);
  }
  for (const [date, notice] of Object.entries(draft.notices ?? {})) {
    if (notice.kind !== 'closure') continue;
    if (dates[date] && Object.values(dates[date]).some((entries) => entries.length))
      throw new Error('Remove meal assignments on the closed date ' + date + '.');
    dates[date] = {};
  }
  if (!used.size && !Object.values(draft.notices ?? {}).some((notice) => notice.kind === 'closure'))
    throw new Error('Assign at least one dish or add a closure.');
  const version =
    history.reduce(
      (max, item) => (sameLocation(item.menu, draft) ? Math.max(max, item.menu.version) : max),
      0,
    ) + 1;
  const dishes = Object.fromEntries(
    [...used].map(([id, record]) => [
      id,
      {
        name: record.name,
        diet: record.diet,
        estimate: record.estimate,
        imageKey: record.imageKey,
      },
    ]),
  );
  const menu = parseMenu({
    schemaVersion: 1,
    id: draft.campus.id + '-' + draft.diningHall.id + '-' + draft.validFrom,
    status: 'published',
    timezone: 'Asia/Kolkata',
    version,
    campus: draft.campus,
    diningHall: draft.diningHall,
    validFrom: draft.validFrom,
    validThrough: draft.validThrough,
    meals: draft.meals,
    week,
    dates,
    notices: draft.notices,
    timeOverrides: draft.timeOverrides,
    dishes,
  });
  for (const record of used.values()) {
    for (const ingredient of record.recipe?.ingredients ?? []) {
      const source = catalog.find((item) => item.id === ingredient.dishId);
      if (!source) throw new Error('Missing recipe ingredient for ' + record.name);
      used.set(source.id, source);
    }
  }
  return parseSnapshot(
    JSON.parse(JSON.stringify({ format: 'messy-menu-v1', menu, catalog: [...used.values()] })),
  );
}

export function compareMenus(previous: Menu | undefined, current: Menu) {
  function assignments(menu: Menu) {
    const result = new Map<string, { label: string; value: string }>();
    for (const [day, slots] of [...Object.entries(menu.week), ...Object.entries(menu.dates ?? {})]) {
      if (Object.hasOwn(menu.dates ?? {}, day) && !Object.values(slots).some((entries) => entries.length)) {
        result.set(day, { label: day + ' / Closed', value: '' });
      }
      for (const [meal, entries] of Object.entries(slots)) {
        for (const entry of entries) {
          const dish = menu.dishes[entry.dishId]!;
          result.set([day, meal, entry.dishId].join('/'), {
            label: [day, meal, dish.name].join(' / '),
            value: JSON.stringify([entry, dish]),
          });
        }
      }
    }
    return result;
  }
  const before = previous ? assignments(previous) : new Map<string, { label: string; value: string }>();
  const after = assignments(current);
  return {
    Added: [...after].filter(([key]) => !before.has(key)).map(([, item]) => item.label),
    Removed: [...before].filter(([key]) => !after.has(key)).map(([, item]) => item.label),
    Updated: [...after]
      .filter(([key, item]) => before.has(key) && item.value !== before.get(key)?.value)
      .map(([, item]) => item.label),
    timings: JSON.stringify(previous?.meals) !== JSON.stringify(current.meals),
    exceptions:
      JSON.stringify([previous?.notices ?? {}, previous?.timeOverrides ?? {}]) !==
      JSON.stringify([current.notices ?? {}, current.timeOverrides ?? {}]),
    range: previous?.validFrom !== current.validFrom || previous?.validThrough !== current.validThrough,
  };
}
