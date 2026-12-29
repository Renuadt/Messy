import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSnapshotRepository, loadHistoricalSample } from '../src/data/menu-repository.ts';
import { parseMenu } from '../src/domain/menu.ts';

test('October sample retains all entries, the dish catalog, and the original times', () => {
  const menu = loadHistoricalSample();
  assert.equal(menu.status, 'historical-sample');
  assert.equal(Object.values(menu.week).flatMap(Object.values).flat().length, 217);
  assert.equal(Object.keys(menu.dishes).length, 134);
  assert.equal(Object.values(menu.dishes).filter((dish) => dish.diet === 'unknown').length, 103);
  assert.deepEqual(menu.meals.map((meal) => [meal.startsAt, meal.endsAt, meal.reminderMinutesBefore]), [
    ['07:00', '09:00', 15], ['12:00', '14:00', 15], ['16:30', '17:30', 15], ['19:15', '21:15', 15],
  ]);
});

test('invalid dates, IDs, and classifications fail the validation boundary', () => {
  const menu = loadHistoricalSample();
  assert.throws(() => parseMenu({ ...menu, validFrom: '2026-02-30' }));
  assert.throws(() => parseMenu({ ...menu, validThrough: '2026-09-30' }));
  assert.throws(() => parseMenu({ ...menu, meals: [menu.meals[0], menu.meals[0]] }));
  assert.throws(() => parseMenu({ ...menu, dishes: {} }));
  const key = Object.keys(menu.dishes)[0]!;
  assert.throws(() => parseMenu({ ...menu, dishes: { ...menu.dishes, [key]: { name: 'Example', diet: 'unverified' } } }));
});

test('repository filters by campus, hall and date and never promotes samples to published menus', async () => {
  const menu = loadHistoricalSample();
  const query = { campusId: menu.campus.id, diningHallId: menu.diningHall.id, date: '2026-10-07' };
  assert.equal(await createSnapshotRepository([menu]).findPublished(query), undefined);
  const repo = createSnapshotRepository([
    { ...menu, status: 'published', version: 2 },
    { ...menu, status: 'published', version: 3 },
  ]);
  assert.equal((await repo.findPublished(query))?.version, 3);
  assert.equal(await repo.findPublished({ ...query, date: '2026-11-01' }), undefined);
  assert.equal(await repo.findPublished({ ...query, diningHallId: 'other' }), undefined);
  assert.equal(await repo.findPublished({ ...query, campusId: 'other' }), undefined);
});
