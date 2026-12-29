import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvHeaders, makeSnapshot, readMenuFile, snapshotDraft } from '../src/domain/menu-import.ts';
import { draftFromOcr } from '../src/domain/ocr-menu.ts';
import { composePublication, parsePublication, preferPublication } from '../src/domain/publication.ts';
import { estimateFor } from '../src/domain/nutrition.ts';
import { mealsOnDate } from '../src/domain/schedule.ts';
import { readAdmin } from '../src/storage/admin.ts';

const catalog = readAdmin(null).catalog;
const base = () =>
  readMenuFile(
    'menu.csv',
    csvHeaders.join(',') +
      '\nsrm-university-ap,SRM University AP,hall,Hall,2027-01-01,2027-01-31,mon,lunch,Lunch,12:00,14:00,Steam Rice,Rice,false',
  );

test('OCR keeps uncertain lines for review and extracts labeled times and catalog candidates', () => {
  const draft = draftFromOcr('NOTICE BOARD\nMonday\nLUNCH 12:00 - 14:00\nSteam Rice\n');
  assert.equal(draft.rows[0]?.when, '');
  assert.equal(draft.rows[1]?.when, 'mon');
  assert.equal(draft.rows[1]?.name, 'Steam Rice');
  assert.equal(draft.meals[0]?.startsAt, '12:00');
  assert.throws(() => makeSnapshot(draft, catalog, []));
});

test('dated closures and replacement hours round trip without changing regular service', () => {
  const draft = base();
  draft.notices = { '2027-01-11': { kind: 'closure', text: 'Building maintenance' } };
  draft.timeOverrides = { '2027-01-04': { lunch: { startsAt: '13:00', endsAt: '15:00' } } };
  const first = makeSnapshot(draft, catalog, []);
  assert.equal(mealsOnDate(first.menu, '2027-01-11').length, 0);
  assert.equal(mealsOnDate(first.menu, '2027-01-04')[0]?.startsAt.toISOString(), '2027-01-04T07:30:00.000Z');
  assert.equal(mealsOnDate(first.menu, '2027-01-18')[0]?.meal.startsAt, '12:00');
  const restored = snapshotDraft(first);
  assert.deepEqual(restored.notices, draft.notices);
  assert.deepEqual(restored.timeOverrides, draft.timeOverrides);
  delete restored.notices?.['2027-01-11'];
  assert.equal(mealsOnDate(makeSnapshot(restored, catalog, [first]).menu, '2027-01-11').length, 1);
});

test('shared releases reject wrong campuses, duplicate versions and private fields and keep newest valid data', () => {
  const draft = base();
  const first = makeSnapshot(draft, catalog, []);
  const second = makeSnapshot(draft, catalog, [first]);
  const older = composePublication([first], new Date('2027-01-01T00:00:00Z'));
  const newer = composePublication([first, second], new Date('2027-01-02T00:00:00Z'));
  assert.equal(newer.snapshots[0]?.menu.version, 2);
  assert.deepEqual(parsePublication(JSON.parse(JSON.stringify(newer))), newer);
  assert.equal(preferPublication(newer, older), newer);
  assert.throws(() => composePublication([first, first]), /duplicate version/);
  assert.throws(() => parsePublication({ ...newer, diary: [] }));
  draft.campus = { id: 'other-campus', name: 'Other campus' };
  assert.throws(() => composePublication([makeSnapshot(draft, catalog, [])]), /SRM/);
});

test('nutrition matching leaves modified preparations unknown', () => {
  assert.equal(estimateFor(' CUT   WATERMELON ').confidence, 'reference estimate');
  assert.equal(estimateFor('Cut Pappya').source?.url, estimateFor('Cut Papaya').source?.url);
  assert.equal(estimateFor('Watermelon Shake').confidence, 'unknown');
});
