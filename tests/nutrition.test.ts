import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimateFor, matchNutrition, references, nutritionTotals } from '../src/domain/nutrition.ts';
import { estimateSchema, calculateRecipe } from '../src/domain/nutrition-record.ts';
import { portionRatio, privateFood, outsideEntry } from '../src/domain/servings.ts';
import { createDiningStore, diningSchema } from '../src/storage/dining.ts';
import { mergePersonalBackup, readPersonalBackup } from '../src/storage/backup.ts';
import { readAdmin } from '../src/storage/admin.ts';
import { makeSnapshot, readMenuFile, csvHeaders } from '../src/domain/menu-import.ts';
test('versioned USDA rows have unique IDs, validated amounts and source links', () => {
  assert.equal(new Set(references.map((row) => row.id)).size, references.length);
  for (const row of references) {
    assert.ok(row.version);
    assert.ok(estimateSchema.parse(row.estimate).source?.url.includes(String(row.id)));
  }
  assert.throws(() => estimateSchema.parse({ ...estimateFor('Idli'), source: null }));
  assert.throws(() => estimateSchema.parse({ ...estimateFor('Idli'), servingGrams: -1 }));
});
test('regional and declared aliases work without fuzzy or composite assignments', () => {
  assert.equal(estimateFor('  PLAIN   IDLY ').values.kcal, 128);
  assert.equal(estimateFor('local special', ['Plain idli']).values.kcal, 128);
  assert.equal(estimateFor('Fried idli', ['Idli']).confidence, 'unknown');
  assert.equal(matchNutrition('Idli', ['Dosa, plain']).kind, 'ambiguous');
  for (const name of [
    'Lemonade',
    'Fried idli',
    'Carrot Idli / Idli',
    'Chicken Biryani',
    'Sweetened curd',
    'Rice papad',
  ])
    assert.equal(estimateFor(name).confidence, 'unknown');
});
test('edible fraction, oil, water and cooked yield scale independently; raw cannot substitute for cooked', () => {
  const recipe = {
    servingGrams: 100,
    cookedGrams: 200,
    ingredients: [
      { dishId: 'rice', grams: 100, ediblePercent: 80, state: 'raw' as const },
      { dishId: 'water', grams: 150 },
      { dishId: 'oil', grams: 5 },
    ],
  };
  const lookup = (id: string) =>
    references.find((r) => r.id === (id === 'rice' ? 169756 : id === 'water' ? 174158 : 171025))!.estimate;
  const source = lookup('rice').source!;
  assert.equal(calculateRecipe(recipe, lookup, source).values.kcal, 168.1);
  assert.throws(() =>
    calculateRecipe(recipe, (id) => (id === 'rice' ? estimateFor('Steam Rice') : lookup(id)), source),
  );
});
test('personal measures require explicit conversions', () => {
  for (const unit of ['piece', 'cup', 'bowl'] as const)
    assert.equal(portionRatio(1.5, { unit, grams: 80 }, 100), 1.2);
  assert.equal(portionRatio(32, { unit: 'g', grams: 1 }, 100), 0.32);
  assert.throws(() => portionRatio(2, { unit: 'bowl', grams: 0 }, 100));
});
const food = privateFood.parse({
  id: 'private:test',
  name: 'My snack',
  estimate: {
    confidence: 'personal label',
    servingGrams: 30,
    source: null,
    values: { kcal: 100, protein: null, carbs: null, fat: 0 },
  },
});
const entry = outsideEntry(food, '2027-01-31', 1.25, 'log');
test('offline unknown and zero are different and coverage is per nutrient', () => {
  const result = nutritionTotals([entry, { estimate: estimateFor('Plain idli'), portions: 1 }]);
  assert.deepEqual(result.known, { kcal: 2, protein: 1, carbs: 1, fat: 2 });
  assert.equal(result.values.kcal, 253);
  assert.equal(nutritionTotals([entry]).values.protein, null);
});
test('private labels and servings survive storage and v1 merge, old estimates stay frozen', () => {
  const old = readPersonalBackup(
    JSON.stringify({
      format: 'messy-personal-v1',
      preferences: { favoriteIds: [], notes: [] },
      dining: {
        entries: [{ ...entry, id: 'old', dishId: 'rice', estimate: estimateFor('Steam Rice') }],
        profile: null,
        onboardingSeen: false,
      },
    }),
  );
  let raw = '';
  const store = createDiningStore(() => ({
    getItem: () => raw,
    setItem: (_, s) => {
      raw = s;
    },
  }));
  const next = diningSchema.parse({
    ...old.dining,
    entries: [entry],
    foods: [food],
    servings: [{ id: 'rice', amount: 1, measure: { unit: 'cup', grams: 80 } }],
  });
  assert.ok(store.save(next));
  const merged = mergePersonalBackup(old, { ...old, dining: store.load() });
  merged.dining.foods![0]!.estimate.values.kcal = 5;
  assert.equal(merged.dining.entries[1]!.estimate.values.kcal, 100);
  assert.equal(merged.dining.entries[0]!.estimate.values.kcal, 130);
  assert.equal(merged.dining.servings![0]!.measure.grams, 80);
  assert.throws(() => diningSchema.parse({ ...next, foods: [food, food] }));
});
test('monthly CSV reuses approved estimates by alias and stable id', () => {
  const item = readAdmin(null).catalog.find((d) => d.name === 'Plain idli')!;
  for (const month of ['01', '02']) {
    const csv =
      csvHeaders.join(',') +
      '\n' +
      'campus,Campus,hall,Hall,2027-' +
      month +
      '-01,2027-' +
      month +
      '-28,mon,breakfast,Breakfast,07:00,09:00,Plain idly,Main,false';
    const snap = makeSnapshot(readMenuFile('menu.csv', csv), [{ ...item, aliases: ['Plain idly'] }], []);
    assert.equal(snap.menu.dishes[item.id]?.estimate?.values.kcal, 128);
  }
});
