import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  compareMenus,
  csvHeaders,
  makeSnapshot,
  parseCsv,
  readMenuFile,
  resolveRow,
} from '../src/domain/menu-import.ts';
import { readAdmin } from '../src/storage/admin.ts';
import { calculateRecipe, recipeSchema } from '../src/domain/nutrition-record.ts';
import { estimateFor } from '../src/domain/nutrition.ts';
import { getMealStatus, mealsOnDate } from '../src/domain/schedule.ts';

const catalog = readAdmin(null).catalog;
function menuCsv(rows: string[]) {
  return (
    csvHeaders.join(',') +
    '\r\n' +
    rows.map((row) => 'campus,Campus,hall,Hall,2027-01-01,2027-01-31,' + row).join('\r\n')
  );
}
const rice = 'mon,lunch,Lunch,12:00,14:00,Steam Rice,Main,false';

test('CSV handles quoted commas and escaped quotes and rejects malformed quoting', () => {
  assert.deepEqual(parseCsv('"Biryani, Paneer","a""b"\r\n'), [['Biryani, Paneer', 'a"b']]);
  assert.throws(() => parseCsv('"unfinished'), /Unclosed/);
  assert.throws(() => parseCsv('"unquoted"extra'), /Unexpected/);
});

test('accepting and re-importing a snapshot retains assignments and increments its local version', () => {
  const draft = readMenuFile('menu.csv', menuCsv([rice, '2027-01-11,,,,,,,']));
  const first = makeSnapshot(draft, catalog, []);
  const restored = readMenuFile('version.json', JSON.stringify(first));
  const second = makeSnapshot(restored, catalog, [first]);
  assert.equal(second.menu.version, 2);
  assert.deepEqual(second.menu.week, first.menu.week);
  assert.deepEqual(second.menu.dates, first.menu.dates);
  assert.deepEqual(second.catalog, first.catalog);
  assert.deepEqual(compareMenus(first.menu, second.menu).Updated, []);
  assert.equal(mealsOnDate(second.menu, '2027-01-11').length, 0);
});

test('duplicate assignments, invalid dates, and unmatched rows block acceptance', () => {
  assert.throws(
    () => makeSnapshot(readMenuFile('menu.csv', menuCsv([rice, rice])), catalog, []),
    /Duplicate dish/,
  );
  assert.throws(
    () => makeSnapshot(readMenuFile('menu.csv', menuCsv([rice.replace('mon', '2027-02-01')])), catalog, []),
    /outside the effective range/,
  );
  assert.throws(
    () =>
      makeSnapshot(
        readMenuFile('menu.csv', menuCsv([rice.replace('Steam Rice', 'Different rice')])),
        catalog,
        [],
      ),
    /Review the catalog match/,
  );
  assert.throws(
    () => makeSnapshot(readMenuFile('menu.csv', menuCsv([rice.replace('12:00', '27:00')])), catalog, []),
    /startsAt/,
  );
});

test('declared spelling aliases resolve while divergent imported nutrition needs explicit review', () => {
  const record = catalog.find((item) => item.name === 'Steam Rice')!;
  const local = { ...record, aliases: ['Plain steamed rice'] };
  const draft = readMenuFile('menu.csv', menuCsv([rice.replace('Steam Rice', 'plain  steamed rice')]));
  assert.equal(resolveRow(draft.rows[0]!, [local], [])?.id, local.id);
  const imported = { ...local, estimate: { ...local.estimate, servingGrams: 150 } };
  const row = { ...draft.rows[0]!, incomingId: local.id };
  assert.equal(resolveRow(row, [local], [imported]), undefined);
  assert.equal(resolveRow({ ...row, catalogId: local.id }, [local], [imported])?.id, local.id);
});

test('date-specific upcoming meals work beyond a week', () => {
  const draft = readMenuFile('menu.csv', menuCsv([rice.replace('mon', '2027-01-25')]));
  const snapshot = makeSnapshot(draft, catalog, []);
  const status = getMealStatus(snapshot.menu, new Date('2027-01-02T00:00:00+05:30'));
  assert.equal(status.upcoming?.date, '2027-01-25');
});

test('recipe estimate scales quantities by cooked yield and carries unknowns per nutrient', () => {
  const reference = estimateFor('Steam Rice');
  const recipe = recipeSchema.parse({
    cookedGrams: 400,
    servingGrams: 100,
    ingredients: [{ dishId: 'rice', grams: 200 }],
  });
  const result = calculateRecipe(
    recipe,
    () => ({ ...reference, values: { ...reference.values, protein: null } }),
    reference.source!,
  );
  assert.equal(result.values.kcal, 65);
  assert.equal(result.values.protein, null);
  assert.equal(result.confidence, 'recipe estimate');
  assert.equal(result.servingGrams, 100);
  assert.equal(calculateRecipe(recipe, () => undefined, reference.source!).confidence, 'unknown');
});
