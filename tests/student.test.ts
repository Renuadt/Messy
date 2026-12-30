import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadHistoricalSample } from '../src/data/menu-repository.ts';
import type { Menu } from '../src/domain/menu.ts';
import {
  archiveService,
  departure,
  countdownLabel,
  dailyMenuText,
  mealCalendar,
  studentService,
} from '../src/domain/student-service.ts';
import { mergePersonalBackup, readPersonalBackup, savePersonalBackup } from '../src/storage/backup.ts';
import type { PersonalBackup } from '../src/storage/backup.ts';
import { emptyProfile, diningKey } from '../src/storage/dining.ts';
import { preferencesKey } from '../src/storage/preferences.ts';

const archive = loadHistoricalSample();
const approved: Menu = { ...archive, status: 'published' };
const nextMonth: Menu = {
  ...approved,
  id: 'november',
  version: 2,
  validFrom: '2026-11-01',
  validThrough: '2026-11-30',
};
test('a closed weekly service resumes after multiple skipped Mondays', () => {
  const sparse: Menu = {
    ...approved,
    week: { mon: { lunch: approved.week.mon.lunch! }, tue: {}, wed: {}, thu: {}, fri: {}, sat: {}, sun: {} },
    dates: { '2026-10-12': {}, '2026-10-19': {} },
  };
  const result = studentService(sparse, [sparse], new Date('2026-10-05T15:00:00+05:30'));
  assert.equal(result.next?.slot.date, '2026-10-26');
});

const instant = (value: string) => new Date(value + '+05:30');

test('serving starts and closes at the actual meal boundaries and identifies the next slot', () => {
  const opening = studentService(approved, [approved], instant('2026-10-30T12:00:00'));
  assert.equal(opening.current?.meal.id, 'lunch');
  assert.equal(opening.next?.slot.meal.id, 'snack');
  const closing = studentService(approved, [approved], instant('2026-10-30T14:00:00'));
  assert.equal(closing.current, undefined);
  assert.equal(closing.next?.slot.meal.id, 'snack');
  assert.equal(countdownLabel(3_660_000), '01:01:00');
  assert.equal(countdownLabel(18_001), '00:00:19');
});

test('tomorrow breakfast crosses calendar and accepted snapshot boundaries', () => {
  const evening = studentService(approved, [nextMonth, approved], instant('2026-10-31T22:30:00'));
  assert.equal(evening.next?.menu.id, 'november');
  assert.equal(evening.next?.slot.meal.id, 'breakfast');
  assert.equal(evening.next?.slot.date, '2026-11-01');
  const midnight = studentService(nextMonth, [nextMonth, approved], instant('2026-11-01T00:00:00'));
  assert.equal(midnight.next?.slot.date, '2026-11-01');
});

test('archived and superseded menus do not show live service or official reminders', () => {
  const now = instant('2026-10-30T12:00:00');
  assert.equal(studentService(archive, [archive], now).active, false);
  assert.equal(studentService(approved, [approved], instant('2026-11-01T12:00:00')).active, false);
  assert.equal(studentService(approved, [{ ...approved, version: 2 }, approved], now).active, false);
  const slot = studentService(approved, [approved], now).next!.slot;
  assert.throws(() => mealCalendar(archive, slot, now));
  assert.match(mealCalendar(approved, slot, now), /BEGIN:VALARM\r\nACTION:DISPLAY/);
  assert.match(mealCalendar(approved, slot, now), /DTSTART:20261030T110000Z/);
  assert.match(dailyMenuText(archive, '2026-10-30'), /Historical sample/);
  assert.match(dailyMenuText(approved, '2026-10-30'), /Steam Rice/);
});

const local: PersonalBackup = {
  format: 'messy-personal-v1',
  preferences: {
    favoriteIds: ['rice'],
    notes: [{ id: 'one', date: '2026-10-30', mealId: 'lunch', text: 'Keep this' }],
  },
  dining: { profile: emptyProfile, entries: [], onboardingSeen: false },
};

test('private backups validate their format and merge without overwriting existing notes or profile', () => {
  const incoming = readPersonalBackup(
    JSON.stringify({
      ...local,
      preferences: {
        ...local.preferences,
        favoriteIds: ['rice', 'dal'],
        notes: [{ ...local.preferences.notes[0], text: 'Replace' }],
      },
      dining: { ...local.dining, profile: { ...emptyProfile, foods: 'Dal' } },
    }),
  );
  const merged = mergePersonalBackup(local, incoming);
  assert.deepEqual(merged.preferences.favoriteIds, ['rice', 'dal']);
  assert.equal(merged.preferences.notes[0]?.text, 'Keep this');
  assert.equal(merged.dining.profile?.foods, '');
  assert.throws(() => readPersonalBackup(JSON.stringify({ format: 'messy-menu-v1' })));
});

test('private backup storage rolls back preferences if the diary write fails', () => {
  const values = new Map([[preferencesKey, 'original preferences']]);
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key === diningKey) throw new Error('Quota');
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
  assert.throws(() => savePersonalBackup(storage, local), /Quota/);
  assert.equal(values.get(preferencesKey), 'original preferences');
});

test('exact countdown clamps past times and retains days in the hour column', () => {
  assert.equal(countdownLabel(-1), '00:00:00');
  assert.equal(countdownLabel(1), '00:00:01');
  assert.equal(countdownLabel(90061000), '25:01:01');
});

test('walking and arrival minutes move the cutoff earlier, including across midnight', () => {
  const opening = instant('2026-10-03T00:10:00').getTime();
  assert.equal(departure(opening, 10, 3), instant('2026-10-02T23:57:00').getTime());
  assert.ok(departure(opening, 0, 0, true) < opening);
});

test('archive replay follows campus midnight without promoting the menu', () => {
  const evening = archiveService(archive, instant('2027-01-04T22:30:00'));
  const midnight = archiveService(archive, instant('2027-01-05T00:00:00'));
  assert.equal(evening.next?.slot.startsAt.getTime(), instant('2027-01-05T07:00:00').getTime());
  assert.equal(midnight.next?.slot.startsAt.getTime(), evening.next?.slot.startsAt.getTime());
  assert.equal(archive.status, 'historical-sample');
});
