import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPreferencesStore } from '../src/storage/preferences.ts';

test('favorites and notes round trip through versioned local storage', () => {
  const values = new Map<string, string>();
  const store = createPreferencesStore(() => ({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
  }));
  const preferences = {
    favoriteIds: ['dish-demo'],
    notes: [{ id: 'note-1', date: '2026-10-01', mealId: 'lunch', text: 'More rice' }],
  };
  assert.equal(store.save(preferences), true);
  assert.deepEqual(store.load(), preferences);
});

test('unavailable or invalid local storage leaves the public menu usable', () => {
  const unavailable = createPreferencesStore(() => { throw new Error('Blocked'); });
  assert.deepEqual(unavailable.load(), { favoriteIds: [], notes: [] });
  assert.equal(unavailable.save({ favoriteIds: [], notes: [] }), false);
  const corrupt = createPreferencesStore(() => ({ getItem: () => 'corrupt', setItem: () => {} }));
  assert.deepEqual(corrupt.load(), { favoriteIds: [], notes: [] });
});
