import { useState } from 'react';
import type { Menu } from '../domain/menu.ts';
import { mealsOnDate } from '../domain/schedule.ts';
import { nutritionTotals } from '../domain/nutrition.ts';
import { dishFor, dateLabel, dietLabels } from './sample.ts';
import type { Dish } from './sample.ts';
import { Portion } from './Detail.tsx';
import { Food, Icon } from './Art.tsx';
import { nutrientValue } from './Progress.tsx';

export function PlateBuilder({
  menu,
  date,
  today,
  initialMeal,
  done,
  cancel,
}: {
  menu: Menu;
  date: string;
  today: string;
  initialMeal?: string;
  done: (items: { dish: Dish; portions: number }[]) => void;
  cancel: () => void;
}) {
  const slots = mealsOnDate(menu, date);
  const [meal, setMeal] = useState(initialMeal ?? slots[0]?.meal.id);
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const items = (slots.find((slot) => slot.meal.id === meal)?.entries ?? [])
    .map((entry) => dishFor(menu, entry.dishId, meal!))
    .filter((dish, index, all) => all.findIndex((item) => item.id === dish.id) === index);
  const picked = items.flatMap((dish) => (chosen[dish.id] ? [{ dish, portions: chosen[dish.id]! }] : []));
  const totals = nutritionTotals(picked.map(({ dish, portions }) => ({ estimate: dish.estimate, portions })));
  return (
    <main className="phase4 plate-builder" id="content" tabIndex={-1}>
      <header className="phase-heading">
        <div>
          <p className="eyeline">
            {menu.status === 'historical-sample' ? 'Archive · ' : ''}
            {dateLabel(date)}
          </p>
          <h1>Build my plate</h1>
        </div>
        <button className="round" aria-label="Close plate builder" onClick={cancel}>
          <Icon name="close" />
        </button>
      </header>
      <div className="filter-strip" aria-label="Meal choices">
        {slots.map((slot) => (
          <button
            key={slot.meal.id}
            aria-pressed={slot.meal.id === meal}
            onClick={() => {
              setMeal(slot.meal.id);
              setChosen({});
            }}
          >
            {slot.meal.label}
          </button>
        ))}
      </div>
      <div className="phase-card plate-selection">
        <div className="heading">
          <h2>Your plate</h2>
          <b>{picked.length} selected</b>
        </div>
        <p aria-live="polite">
          {totals.values.kcal === null
            ? 'Energy estimate unavailable'
            : nutrientValue(totals.values.kcal, 'kcal')}
          {totals.missing > 0 && ' · ' + totals.missing + ' unknown'}
        </p>
        {picked.map(({ dish, portions }) => (
          <div className="plate-picked" key={dish.id}>
            <strong>{dish.name}</strong>
            <Portion value={portions} set={(value) => setChosen({ ...chosen, [dish.id]: value })} />
          </div>
        ))}
        <button className="primary" disabled={!picked.length} onClick={() => done(picked)}>
          Log plate for today <Icon name="arrow" />
        </button>
        <small>Diary date · {dateLabel(today)}</small>
      </div>
      <section className="phase-card plate-options">
        <h2>Available dishes</h2>
        {!items.length && <p>No dishes listed for this meal.</p>}
        {items.map((dish) => (
          <div className="menu-dish" key={dish.id}>
            <div className="dish-open">
              <Food dish={dish} thumbnail />
              <span>
                <strong>{dish.name}</strong>
                <small>{dietLabels[dish.diet]}</small>
              </span>
            </div>
            <button
              className="round quick-log"
              aria-label={(chosen[dish.id] ? 'Remove ' : 'Add ') + dish.name}
              aria-pressed={!!chosen[dish.id]}
              onClick={() => setChosen({ ...chosen, [dish.id]: chosen[dish.id] ? 0 : 1 })}
            >
              <Icon name={chosen[dish.id] ? 'tick' : 'plus'} size={18} />
            </button>
          </div>
        ))}
      </section>
    </main>
  );
}
