import { recipeImport } from '../src/domain/nutrition-record.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  commitPlate,
  compare,
  conflict,
  contribution,
  memory,
  restorePlate,
  snapshot,
  sourceKind,
  startingPortion,
  suggestions,
} from '../src/domain/mentor.ts';
import { estimateFor, nutritionTotals } from '../src/domain/nutrition.ts';
import { createDiningStore, diningSchema, emptyProfile } from '../src/storage/dining.ts';
import { mergePersonalBackup, readPersonalBackup } from '../src/storage/backup.ts';
import { loadHistoricalSample } from '../src/data/menu-repository.ts';
import { mealsOnDate } from '../src/domain/schedule.ts';
const make = (name: string) => ({
  id: name,
  originalName: name,
  name,
  diet: 'vegetarian' as const,
  meal: 'lunch',
  estimate: estimateFor(name),
});
const rice = make('Steam Rice'),
  curd = make('Curd'),
  other = make('Pongal');
const sample = [
  { dish: rice, portions: 1.5 },
  { dish: curd, portions: 1 },
];
const date = '2027-01-01';
let n = 0;
const ids = () => String(++n);
const context = { entries: [], profile: null, onboardingSeen: false };
test('without a profile recommendations follow availability, independent of coverage', () => {
  assert.deepEqual(suggestions([], null, [], []), []);
  assert.equal(
    suggestions([other, rice], { ...emptyProfile, interest: 'fitness' }, [], [])[0]?.dish.id,
    other.id,
  );
  assert.equal(suggestions([rice, other], null, [other.id], [])[0]?.dish.id, other.id);
  const m = loadHistoricalSample();
  assert.deepEqual(mealsOnDate({ ...m, dates: { '2026-10-06': {} } }, '2026-10-06'), []);
});
test('name exclusions override favorites and unknown diet is unconfirmed', () => {
  assert.equal(suggestions([rice], { ...emptyProfile, avoid: 'rice' }, [rice.id], []).length, 0);
  assert.ok(conflict(make('Peanut chutney'), { ...emptyProfile, avoid: 'peanuts' }));
  assert.ok(conflict({ ...rice, diet: 'unknown' }, { ...emptyProfile, diet: 'vegetarian' }));
});
test('portion comparison computes a signed difference only on documented pairs', () => {
  const partial = {
    ...curd,
    estimate: { ...curd.estimate, values: { ...curd.estimate.values, protein: null } },
  };
  const rows = compare(sample[0]!, { dish: partial, portions: 1 });
  assert.equal(rows[0]?.delta, -134);
  assert.equal(rows[1]?.delta, null);
  assert.equal(sourceKind('Curd', curd.estimate), 'approved equivalent');
  assert.equal(sourceKind('Pongal', other.estimate), 'unknown');
});
test('offline goals, saved measures and partial intake remain independent', () => {
  const entries = commitPlate([...sample, { dish: other, portions: 1 }], date, ids);
  const state = diningSchema.parse({
    ...context,
    entries,
    profile: { ...emptyProfile, goals: { protein: 80 } },
    servings: [{ id: rice.id, measure: { unit: 'bowl', grams: 150 }, amount: 1 }],
  });
  assert.equal(startingPortion(rice, state), 1.5);
  assert.match(contribution(rice, state, 1.5, date), /protein at 150 g.*partial diary/);
  assert.equal(nutritionTotals(entries).known.protein, 2);
});
test('memory uses real batches, ratings and modal portions, never edits past logs', () => {
  const draft = structuredClone(sample);
  const first = commitPlate(draft, date, ids);
  draft[0]!.dish.estimate.values.kcal = 99;
  assert.equal(first[0]!.estimate.values.kcal, 130);
  first[0]!.rating = 4;
  const second = commitPlate(sample, '2027-02-01', ids);
  const result = memory([...first, ...second]);
  assert.equal(result.recent[0]?.times, 2);
  assert.equal(result.usual[0]?.times, 2);
  assert.equal(result.recent[0]?.items[0]?.date, '2027-02-01');
  assert.match(suggestions([other, rice], null, [], first)[0]!.reason, /4\/5/);
  assert.equal(memory(first.map((e) => ({ ...e, plateId: undefined }))).recent.length, 2);
});
test('repeating requires all choices, adjusts reference grams and respects exclusions', () => {
  const lines = snapshot(sample);
  assert.equal(restorePlate(lines, [rice], null), null);
  assert.equal(restorePlate(lines, [rice, curd], { ...emptyProfile, avoid: 'curd' }), null);
  assert.equal(
    restorePlate(lines, [{ ...rice, estimate: { ...rice.estimate, servingGrams: 50 } }, curd], null)?.[
      rice.id
    ],
    3,
  );
});
test('profile limits, old backups and saved plates survive offline storage', () => {
  const legacy = readPersonalBackup(
    JSON.stringify({
      format: 'messy-personal-v1',
      preferences: { favoriteIds: [], notes: [] },
      dining: context,
    }),
  );
  for (const patch of [{ name: 'x'.repeat(41) }, { goals: { protein: -1 } }])
    assert.throws(() => diningSchema.parse({ ...context, profile: { ...emptyProfile, ...patch } }));
  const updated = {
    ...legacy,
    dining: {
      ...context,
      profile: { ...emptyProfile, name: 'Adi' },
      plates: [{ id: 'plate', date, meal: 'lunch', lines: snapshot(sample) }],
    },
  };
  let raw = '';
  const store = createDiningStore(() => ({
    getItem: () => raw,
    setItem: (_, v) => {
      raw = v;
    },
  }));
  assert.ok(store.save(mergePersonalBackup(legacy, updated).dining));
  assert.deepEqual(store.load().plates, updated.dining.plates);
  assert.equal(store.load().profile?.name, 'Adi');
});

test('CoFID homemade equivalents keep incompatible carbohydrate values unknown', () => {
  const korma = estimateFor('Chicken Korma');
  assert.equal(korma.values.kcal, 127);
  assert.equal(korma.values.carbs, null);
  assert.equal(estimateFor('Gulab Jamun').values.kcal, 273);
  assert.equal(sourceKind('Chicken Korma', korma), 'approved equivalent');
  assert.equal(estimateFor('Vegetable korma').values.kcal, null);
});
test('reviewed recipe imports validate yield, serving evidence and provenance', () => {
  const input = {
    dishId: 'example',
    source: { name: 'Test only', url: 'https://example.org' },
    portionNote: 'Unit test',
    recipe: { ingredients: [{ dishId: 'rice', grams: 20 }], servingGrams: 30, cookedGrams: 40 },
  };
  assert.deepEqual(recipeImport.parse(input), input);
  assert.throws(() => recipeImport.parse({ ...input, portionNote: '' }));
  assert.throws(() => recipeImport.parse({ ...input, recipe: { ...input.recipe, cookedGrams: 10 } }));
});
