import { useEffect, useRef, useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import type { ScheduledMeal } from '../domain/schedule.ts';
import type { PersonalNote } from '../storage/preferences.ts';
import { resolveFoodImage } from '../prototype/food-catalog.ts';
import { Food, Icon } from '../prototype/Art.tsx';
import { dietLabels, dishFor, timeLabel } from '../prototype/sample.ts';
import type { Dish } from '../prototype/sample.ts';

interface Props {
  menu: Menu;
  ratings?: Record<string, number>;
  slot: ScheduledMeal;
  query: string;
  filter: string;
  favorites: ReadonlySet<string>;
  open: boolean;
  active: boolean;
  notes: PersonalNote[];
  onDish: (dish: Dish) => void;
  onLog: (dish: Dish) => void;
  onFavorite: (id: string) => void;
  onAddNote: (text: string) => void;
  onRemoveNote: (id: string) => void;
}

export function MealSection({
  menu,
  ratings = {},
  slot,
  query,
  filter,
  favorites,
  open,
  active,
  notes,
  onDish,
  onLog,
  onFavorite,
  onAddNote,
  onRemoveNote,
}: Props) {
  const [note, setNote] = useState('');
  const details = useRef<HTMLDetailsElement>(null);
  const { meal } = slot;
  const searching = !!query || filter !== 'all';

  useEffect(() => {
    if (details.current) details.current.open = open;
  }, [open, searching]);
  const entries = slot.entries.flatMap((entry) => {
    const dish = dishFor(menu, entry.dishId, meal.id);
    const matches = (dish.name + ' ' + dish.originalName + ' ' + entry.category)
      .toLowerCase()
      .includes(query);
    const included =
      filter === 'all' ||
      filter === dish.diet ||
      (filter === 'highlighted' && entry.highlighted) ||
      (filter === 'favorites' && favorites.has(dish.id));
    return matches && included ? [dish] : [];
  });

  return (
    <details ref={details} id={'meal-' + meal.id} className={'menu-meal' + (active ? ' serving' : '')}>
      <summary>
        <span>
          <strong>{meal.label}</strong>
          <small>
            {timeLabel(meal.startsAt)} – {timeLabel(meal.endsAt)}
            {meal.endsAt < meal.startsAt ? ' next day' : ''}
          </small>
        </span>
        <span className="meal-summary-end">
          <small>{active ? 'Serving' : entries.length + ' dishes'}</small>
          <Icon name="next" size={16} />
        </span>
      </summary>
      <div className="meal-content">
        {entries.length === 0 && <p>No matching dishes.</p>}
        <ul>
          {entries.map((dish, index) => (
            <li key={dish.id + '/' + index} className="menu-dish">
              <button className="dish-open" onClick={() => onDish(dish)}>
                <Food dish={dish} thumbnail />
                <span>
                  <strong>{dish.name}</strong>
                  <small>
                    {dietLabels[dish.diet]}
                    {ratings[dish.id] && ' · Your rating ' + ratings[dish.id] + '/5'}
                    {resolveFoodImage(dish.imageKey ?? dish.name)?.category && ' · Category photo'}
                  </small>
                </span>
              </button>
              <button
                className="round"
                aria-label={'Save ' + dish.name}
                aria-pressed={favorites.has(dish.id)}
                onClick={() => onFavorite(dish.id)}
              >
                <Icon name="saved" size={18} filled={favorites.has(dish.id)} />
              </button>
              <button className="round quick-log" aria-label={'Log ' + dish.name} onClick={() => onLog(dish)}>
                <Icon name="plus" size={18} />
              </button>
            </li>
          ))}
        </ul>
        <details className="menu-notes">
          <summary>Personal notes {notes.length > 0 && '(' + notes.length + ')'}</summary>
          <ul>
            {notes.map((item) => (
              <li key={item.id}>
                {item.text} <button onClick={() => onRemoveNote(item.id)}>Remove note</button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (note.trim()) {
                onAddNote(note.trim());
                setNote('');
              }
            }}
          >
            <input
              aria-label="Personal note"
              placeholder="Add a personal note"
              value={note}
              maxLength={120}
              onChange={(event) => setNote(event.target.value)}
            />
            <button className="phase-button" disabled={!note.trim()}>
              Add
            </button>
          </form>
        </details>
      </div>
    </details>
  );
}
