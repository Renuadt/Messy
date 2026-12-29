import { useEffect, useRef, useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import { MenuNotice } from './MenuNotice.tsx';
import { addDays, mealsOnDate } from '../domain/schedule.ts';
import { dateLabel } from '../prototype/sample.ts';
import type { Dish } from '../prototype/sample.ts';
import type { Preferences } from '../storage/preferences.ts';
import { Icon } from '../prototype/Art.tsx';
import { MealSection } from './MealSection.tsx';

interface Props {
  menu: Menu;
  date: string;
  today: string;
  activeMeal?: string;
  activeDate?: string;
  initialMeal?: string;
  ratings?: Record<string, number>;
  setDate: (date: string) => void;
  preferences: Preferences;
  save: (next: Preferences) => void;
  onFavorite: (id: string) => void;
  onDish: (dish: Dish) => void;
  onLog: (dish: Dish) => void;
  build: () => void;
}
const filters = [
  ['all', 'All dishes'],
  ['vegetarian', 'Vegetarian'],
  ['egg', 'Egg'],
  ['non-vegetarian', 'Non-veg'],
  ['unknown', 'Diet unknown'],
  ['highlighted', 'Highlighted'],
  ['favorites', 'Saved'],
] as const;

export function App({
  menu,
  date,
  today,
  activeMeal,
  activeDate,
  initialMeal,
  ratings = {},
  setDate,
  preferences,
  save,
  onFavorite,
  onDish,
  onLog,
  build,
}: Props) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [calendar, setCalendar] = useState(false);
  const day = new Date(date + 'T00:00:00Z').getUTCDay();
  const monday = addDays(date, -((day + 6) % 7));
  const slots = mealsOnDate(menu, date);
  const favorites = new Set(preferences.favoriteIds);
  const week = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = week.current;
    const selected = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip && selected)
      strip.scrollLeft = Math.max(0, selected.offsetLeft - strip.clientWidth / 2 + selected.offsetWidth / 2);
  }, [date]);

  const valid = (value: string) => value >= menu.validFrom && value <= menu.validThrough;
  function moveWeek(amount: number) {
    const next = addDays(date, amount);
    setDate(next < menu.validFrom ? menu.validFrom : next > menu.validThrough ? menu.validThrough : next);
  }

  return (
    <main className="dining-menu phase4" id="content" tabIndex={-1}>
      <header className="phase-heading">
        <div>
          <p className="eyeline">
            {menu.status === 'historical-sample' ? 'October 2026 archive' : menu.diningHall.name}
          </p>
          <h1>Full menu</h1>
        </div>
        <button className="phase-button" aria-expanded={calendar} onClick={() => setCalendar(!calendar)}>
          <Icon name="planner" /> Calendar
        </button>
      </header>
      {calendar && (
        <label className="calendar-picker">
          Choose menu date
          <input
            type="date"
            value={date}
            min={menu.validFrom}
            max={menu.validThrough}
            onChange={(event) => {
              if (valid(event.target.value)) {
                setDate(event.target.value);
                setCalendar(false);
              }
            }}
          />
        </label>
      )}
      <section className="week-card" aria-label="Menu dates">
        <div className="week-head">
          <button
            className="round"
            aria-label="Previous week"
            disabled={date === menu.validFrom}
            onClick={() => moveWeek(-7)}
          >
            <Icon name="previous" />
          </button>
          <strong aria-live="polite">{dateLabel(date)}</strong>
          <button
            className="round"
            aria-label="Next week"
            disabled={date === menu.validThrough}
            onClick={() => moveWeek(7)}
          >
            <Icon name="next" />
          </button>
        </div>
        <div className="week-strip" ref={week}>
          {Array.from({ length: 7 }, (_, index) => addDays(monday, index)).map((value) => (
            <button
              key={value}
              disabled={!valid(value)}
              aria-label={dateLabel(value)}
              aria-pressed={value === date}
              onClick={() => setDate(value)}
            >
              <span>
                {new Date(value + 'T00:00:00Z').toLocaleDateString('en-IN', {
                  weekday: 'short',
                  timeZone: 'UTC',
                })}
              </span>
              <b>{Number(value.slice(-2))}</b>
              {value === today && <small>Today</small>}
            </button>
          ))}
        </div>
      </section>
      <MenuNotice menu={menu} date={date} />
      {slots.length > 0 && (
        <div className="menu-tools">
          <div className="menu-build">
            <button className="phase-button" onClick={build}>
              <Icon name="plus" /> Build a plate
            </button>
            <small>Quick log adds to today’s diary.</small>
          </div>
          <label>
            <span className="visually-hidden">Find dishes</span>
            <input
              type="search"
              placeholder="Search dishes"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="filter-strip" aria-label="Dietary filters">
            {filters.map(([value, name]) => (
              <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
      {!slots.length && menu.notices?.[date]?.kind !== 'closure' && (
        <p className="phase-card">No meals listed for this date.</p>
      )}
      {slots.map((slot, index) => (
        <MealSection
          key={date + '/' + slot.meal.id}
          {...{
            menu,
            ratings,
            slot,
            onDish,
            onLog,
            favorites,
            onFavorite,
            open:
              !!query ||
              filter !== 'all' ||
              (initialMeal ?? (activeDate === date ? activeMeal : undefined) ?? slots[0]?.meal.id) ===
                slot.meal.id,
            active: activeDate === date && activeMeal === slot.meal.id,
            query: query.trim().toLowerCase(),
            filter,
            index,
            notes: preferences.notes.filter((note) => note.date === date && note.mealId === slot.meal.id),
            onAddNote: (text: string) =>
              save({
                ...preferences,
                notes: [...preferences.notes, { id: crypto.randomUUID(), date, mealId: slot.meal.id, text }],
              }),
            onRemoveNote: (id: string) =>
              save({ ...preferences, notes: preferences.notes.filter((note) => note.id !== id) }),
          }}
        />
      ))}
    </main>
  );
}
