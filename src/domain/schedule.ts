import { weekdays } from './menu.ts';
import type { Meal, Menu, MenuEntry } from './menu.ts';

const minuteMs = 60_000;
const dayMs = 24 * 60 * minuteMs;
const campusClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function clockMinutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export function campusDate(instant: Date): string {
  const parts = campusClock.formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((value) => value.type === type)?.value;
  return part('year') + '-' + part('month') + '-' + part('day');
}

export function addDays(date: string, offset: number): string {
  return new Date(Date.parse(date + 'T00:00:00Z') + offset * dayMs).toISOString().slice(0, 10);
}

function weekdayOf(date: string) {
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
  return weekdays[(weekday + 6) % 7]!;
}

export interface ScheduledMeal {
  meal: Meal;
  date: string;
  startsAt: Date;
  endsAt: Date;
  entries: MenuEntry[];
}

export function mealsOnDate(menu: Menu, date: string): ScheduledMeal[] {
  if (date < menu.validFrom || date > menu.validThrough) return [];
  const dayMenu = menu.dates?.[date] ?? menu.week[weekdayOf(date)];
  // IANA campus time is IST (UTC+05:30) throughout the supported modern menu dates.
  const midnight = Date.parse(date + 'T00:00:00+05:30');
  return menu.meals
    .flatMap((regularMeal) => {
      const meal = { ...regularMeal, ...menu.timeOverrides?.[date]?.[regularMeal.id] };
      if (!Object.hasOwn(dayMenu, meal.id)) return [];
      const entries = dayMenu[meal.id];
      if (!entries?.length) return [];
      const start = clockMinutes(meal.startsAt);
      const end = clockMinutes(meal.endsAt);
      return [
        {
          meal,
          date,
          entries,
          startsAt: new Date(midnight + start * minuteMs),
          endsAt: new Date(midnight + (end <= start ? end + 1440 : end) * minuteMs),
        },
      ];
    })
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

export function getMealStatus(menu: Menu, instant: Date) {
  const today = campusDate(instant);
  const yesterday = addDays(today, -1);
  const first = yesterday < menu.validFrom ? menu.validFrom : yesterday;
  const now = instant.getTime();
  const live: ScheduledMeal[] = [];
  let upcoming: ScheduledMeal | undefined;

  // Overrides can suppress weekly slots and add service outside the next week.
  const overrides = Object.keys(menu.dates ?? {});
  const candidates = new Set(overrides.filter((date) => date >= first && date <= menu.validThrough));
  // Each dated replacement may remove the week's only recurring service.
  // Include the next occurrence of that weekday, even after consecutive closures.
  for (const date of [...candidates]) {
    const followingWeek = addDays(date, 7);
    if (followingWeek <= menu.validThrough) candidates.add(followingWeek);
  }
  for (let offset = 0; offset <= 8; offset++) {
    const date = addDays(first, offset);
    if (date > menu.validThrough) break;
    candidates.add(date);
  }
  for (const date of [...candidates].sort()) {
    for (const slot of mealsOnDate(menu, date)) {
      if (slot.startsAt.getTime() > now) {
        upcoming ??= slot;
      } else if (slot.endsAt.getTime() > now) {
        live.push(slot);
      }
    }
    if (upcoming) break;
  }
  return { today, live, upcoming };
}
