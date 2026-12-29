import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateFor, nutritionTotals } from '../src/domain/nutrition.ts';
import { loadHistoricalSample } from '../src/data/menu-repository.ts';
import { createDiningStore, emptyProfile } from '../src/storage/dining.ts';
import type { DiaryEntry } from '../src/storage/dining.ts';
import { diningDay, dishFor, suggestions } from '../src/prototype/sample.ts';

test('nutrition scales known portions and preserves explicit missing values', () => {
  const rice = { estimate: estimateFor('Steam Rice'), portions: 1.5 };
  const biryani = { estimate: estimateFor('Chicken Biryani'), portions: 1 };
  assert.equal(nutritionTotals([rice, biryani]).values.kcal, 195);
  assert.equal(nutritionTotals([rice, biryani]).missing, 1);
  assert.equal(nutritionTotals([biryani]).values.kcal, null);
  assert.equal(nutritionTotals([]).values.kcal, null);
});

test('a date outside the supplied menu shows a weekday-matched archive without claiming live service', () => {
  const day = diningDay(loadHistoricalSample(), new Date('2026-12-27T07:05:00Z'));
  assert.equal(day.date, '2026-10-04');
  assert.equal(day.archive, true);
  assert.equal(day.live, undefined);
  assert.equal(day.next, undefined);
});

test('suggestions explain preference matches and exclude avoid-list matches even when saved', () => {
  const menu = loadHistoricalSample();
  const ids = ['Veg. Paneer Biryani', 'Steam Rice', 'Hyderabadi Murgh dum Biryani'].map((name) =>
    Object.keys(menu.dishes).find((id) => menu.dishes[id]?.name === name)!,
  );
  const dishes = ids.map((id) => dishFor(menu, id, 'lunch'));
  const ranked = suggestions(
    dishes,
    { ...emptyProfile, foods: 'paneer', avoid: 'chicken, murgh' },
    [ids[2]!],
    [],
  );
  assert.equal(ranked[0]?.dish.name, 'Paneer Biryani');
  assert.equal(ranked[0]?.reason, 'Matches a food you like.');
  assert.equal(
    ranked.some((item) => item.dish.id === ids[2]),
    false,
  );
});

test('dining storage starts empty and preserves notes, portions and ratings without overwriting legacy preferences', () => {
  const map = new Map([['messy.preferences.v1', '{"favoriteIds":["dish-rice"],"notes":[]}']]);
  const storage = createDiningStore(() => ({
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  }));
  assert.deepEqual(storage.load().entries, []);
  const entry: DiaryEntry = {
    id: 'a',
    dishId: 'dish-rice',
    name: 'Steam Rice',
    date: '2026-12-27',
    meal: 'lunch',
    portions: 1.5,
    estimate: estimateFor('Steam Rice'),
    note: 'Lunch',
    rating: 4,
  };
  assert.equal(storage.save({ profile: emptyProfile, entries: [entry], onboardingSeen: true }), true);
  assert.deepEqual(storage.load().entries, [entry]);
  assert.match(map.get('messy.preferences.v1') ?? '', /dish-rice/);
});
