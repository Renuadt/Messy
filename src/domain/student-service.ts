import type { Menu } from './menu.ts';
import { addDays, campusDate, getMealStatus, mealsOnDate } from './schedule.ts';
import type { ScheduledMeal } from './schedule.ts';
import { sameLocation } from './menu-import.ts';

export function isEffective(menu: Menu, date: string) {
  return menu.status === 'published' && menu.validFrom <= date && menu.validThrough >= date;
}

export function studentService(menu: Menu, versions: readonly Menu[], now: Date) {
  const date = campusDate(now);
  const location = versions.filter((other) => sameLocation(menu, other) && other.status === 'published');
  const effective = (day: string) => location.find((other) => isEffective(other, day));
  const active = effective(date);
  if (!active || active.id !== menu.id || active.version !== menu.version) {
    return { active: false, current: undefined, next: undefined };
  }
  const yesterday = addDays(date, -1);
  const previous = effective(yesterday);
  const overnight = previous && mealsOnDate(previous, yesterday).find((slot) => slot.endsAt > now);
  const current =
    mealsOnDate(active, date).find((slot) => slot.startsAt <= now && slot.endsAt > now) ?? overnight;

  // Look across accepted revisions without scanning empty months one day at a time.
  const boundaries = [
    ...new Set([
      date,
      ...location.flatMap((version) =>
        [version.validFrom, addDays(version.validThrough, 1)].filter((day) => day > date),
      ),
    ]),
  ].sort();
  for (const [index, day] of boundaries.entries()) {
    const candidate = effective(day);
    if (!candidate) continue;
    const start = Date.parse(day + 'T00:00:00+05:30') - 1;
    const slot = getMealStatus(candidate, new Date(Math.max(start, now.getTime()))).upcoming;
    const end = boundaries[index + 1];
    if (slot && (!end || slot.date < end)) return { active: true, current, next: { slot, menu: candidate } };
  }
  return { active: true, current, next: undefined };
}

export function countdownLabel(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}

export function departure(target: number, walk: number, buffer = 0, closing = false) {
  return target - (walk + buffer + (closing && !buffer ? 1 : 0)) * 60000;
}

export function archiveService(menu: Menu, now: Date) {
  const today = campusDate(now);
  const sample = addDays('2026-10-04', new Date(today).getUTCDay());
  const shift = Date.parse(today) - Date.parse(sample);
  const status = getMealStatus(menu, new Date(now.getTime() - shift));
  const project = (slot: ScheduledMeal) => ({
    ...slot,
    startsAt: new Date(slot.startsAt.getTime() + shift),
    endsAt: new Date(slot.endsAt.getTime() + shift),
  });
  return {
    active: true,
    current: status.live[0] && project(status.live[0]),
    next: status.upcoming && { slot: project(status.upcoming), menu },
    sample,
  };
}

export function dailyMenuText(menu: Menu, date: string) {
  const state =
    menu.status === 'historical-sample' ? 'Historical sample' : 'Local menu version ' + menu.version;
  return [
    menu.campus.name + ' · ' + menu.diningHall.name,
    date + ' · IST · ' + state,
    ...mealsOnDate(menu, date).map((slot) =>
      [
        slot.meal.label +
          ' · ' +
          slot.meal.startsAt +
          '–' +
          slot.meal.endsAt +
          (slot.meal.endsAt < slot.meal.startsAt ? ' next day' : ''),
        ...[...new Set(slot.entries.map((item) => menu.dishes[item.dishId]!.name))].map(
          (name) => '• ' + name,
        ),
      ].join('\n'),
    ),
  ].join('\n\n');
}

const lineBreak = '\r\n';
function calendarText(value: string) {
  return value
    .replaceAll('\\', '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/[,;]/g, (punctuation) => '\\' + punctuation);
}
function utc(date: Date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function foldCalendarLine(line: string) {
  const encoder = new TextEncoder();
  let output = '';
  let width = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (width + bytes > 75) {
      output += lineBreak + ' ';
      width = 1;
    }
    output += char;
    width += bytes;
  }
  return output;
}

export function mealCalendar(menu: Menu, slot: ScheduledMeal, now: Date) {
  if (!isEffective(menu, slot.date) || slot.startsAt <= now)
    throw new Error('Choose an upcoming meal from an accepted menu.');
  const summary = calendarText(slot.meal.label + ' at ' + menu.diningHall.name);
  const reminder = Math.min(
    slot.meal.reminderMinutesBefore ?? 15,
    Math.max(0, Math.floor((slot.startsAt.getTime() - now.getTime()) / 60_000)),
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Messy//Campus meals//EN',
    'BEGIN:VEVENT',
    'UID:' + menu.id + '-' + slot.meal.id + '-' + slot.date + '@messy.local',
    'DTSTAMP:' + utc(now),
    'DTSTART:' + utc(slot.startsAt),
    'DTEND:' + utc(slot.endsAt),
    'SUMMARY:' + summary,
    'LOCATION:' + calendarText(menu.campus.name + ', ' + menu.diningHall.name),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + summary,
    'TRIGGER:' + (reminder ? '-PT' + reminder + 'M' : 'PT0M'),
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(foldCalendarLine)
    .join(lineBreak);
}
