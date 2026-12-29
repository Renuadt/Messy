import assert from 'node:assert/strict';
import { test } from 'node:test';
import { campusDate, getMealStatus, mealsOnDate } from '../src/domain/schedule.ts';
import { loadHistoricalSample } from '../src/data/menu-repository.ts';

test('campus dates turn over at Kolkata midnight, independently of device time', () => {
  assert.equal(campusDate(new Date('2026-10-01T18:29:59Z')), '2026-10-01');
  assert.equal(campusDate(new Date('2026-10-01T18:30:00Z')), '2026-10-02');
  assert.equal(mealsOnDate(loadHistoricalSample(), '2026-10-01')[0]?.startsAt.toISOString(), '2026-10-01T01:30:00.000Z');
});

test('meal start is inclusive, end exclusive, and next breakfast crosses midnight', () => {
  const menu = loadHistoricalSample();
  const atStart = getMealStatus(menu, new Date('2026-10-07T07:00:00+05:30'));
  assert.deepEqual(atStart.live.map(({ meal }) => meal.id), ['breakfast']);
  assert.equal(atStart.upcoming?.meal.id, 'lunch');
  const atEnd = getMealStatus(menu, new Date('2026-10-07T09:00:00+05:30'));
  assert.deepEqual(atEnd.live, []);
  assert.equal(atEnd.upcoming?.meal.id, 'lunch');
  const afterDinner = getMealStatus(menu, new Date('2026-10-07T23:59:59+05:30'));
  assert.equal(afterDinner.upcoming?.meal.id, 'breakfast');
  assert.equal(afterDinner.upcoming?.date, '2026-10-08');
});

test('an overnight meal remains live after midnight and after its service date expires', () => {
  const menu = loadHistoricalSample();
  menu.meals = menu.meals.map((meal) => meal.id === 'dinner' ? { ...meal, endsAt: '01:00' } : meal);
  const during = getMealStatus(menu, new Date('2026-11-01T00:59:59+05:30'));
  assert.equal(during.live[0]?.meal.id, 'dinner');
  assert.equal(during.live[0]?.date, '2026-10-31');
  assert.equal(during.upcoming, undefined);
  const after = getMealStatus(menu, new Date('2026-11-01T01:00:00+05:30'));
  assert.deepEqual(after.live, []);
});

test('upcoming skips closed service dates and respects validity bounds', () => {
  const menu = loadHistoricalSample();
  menu.week.fri = {};
  const before = getMealStatus(menu, new Date('2026-09-01T12:00:00+05:30'));
  assert.equal(before.upcoming?.date, '2026-10-01');
  const thursdayNight = getMealStatus(menu, new Date('2026-10-01T23:00:00+05:30'));
  assert.equal(thursdayNight.upcoming?.date, '2026-10-03');
  assert.deepEqual(mealsOnDate(menu, '2026-11-01'), []);
  assert.equal(getMealStatus(menu, new Date('2026-10-31T22:00:00+05:30')).upcoming, undefined);
});
