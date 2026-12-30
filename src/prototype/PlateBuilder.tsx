import { useState } from 'react';
import { MeasurePicker, weightText, Evidence } from './Measures.tsx';
import type { ServingProps } from './Measures.tsx';
import type { Menu } from '../domain/menu.ts';
import type { Dining, SavedPlate } from '../storage/dining.ts';
import { mealsOnDate } from '../domain/schedule.ts';
import { conflict, snapshot, startingPortion, suggestions, contribution } from '../domain/mentor.ts';
import type { Picked, Choice } from '../domain/mentor.ts';
import { dishFor, dateLabel, dietLabels } from './sample.ts';
import { Portion } from './Detail.tsx';
import { Icon } from './Art.tsx';
import { Comparison, Usual, Projection, Thumbnail } from './PlateTools.tsx';

type Mode = 'Explore' | 'Compare' | 'My usual';
export function PlateBuilder({
  data,
  favorites,
  savePlans,
  servings,
  remember,
  menu,
  date,
  today,
  initialMeal,
  done,
  cancel,
  startUsual,
}: {
  data: Dining;
  favorites: string[];
  savePlans: (p: SavedPlate[]) => void;
  menu: Menu;
  date: string;
  today: string;
  initialMeal?: string;
  startUsual: boolean;
  done: (items: Picked[]) => void;
  cancel: () => void;
} & ServingProps) {
  const slots = mealsOnDate(menu, date);
  const [meal, select] = useState(slots.find((s) => s.meal.id === initialMeal)?.meal.id ?? slots[0]?.meal.id);
  const [mode, show] = useState<Mode>(startUsual ? 'My usual' : 'Explore');
  const [message, say] = useState('');
  const [byMeal, change] = useState<Map<string, Record<string, number>>>(new Map());
  const chosen: Record<string, number> = byMeal.get(meal ?? '') ?? Object.create(null);
  function set(next: Record<string, number>) {
    change(new Map(byMeal).set(meal ?? '', next));
    say('');
  }
  const available = [...new Set(slots.find((s) => s.meal.id === meal)?.entries.map((e) => e.dishId))].map(
    (id) => dishFor(menu, id, meal!),
  );
  const privateChoices: Choice[] = (data.foods ?? []).map((f) => ({
    ...f,
    originalName: f.name,
    meal: meal ?? 'outside food',
    diet: 'unknown',
  }));
  const items: Choice[] = [...available, ...privateChoices];
  const picked = items.flatMap((dish) => (chosen[dish.id] ? [{ dish, portions: chosen[dish.id]! }] : []));
  const recommended = suggestions(available, data.profile, favorites, data.entries);
  const shared = {
    items,
    chosen,
    data,
    today,
    favorites,
    apply: (next: Record<string, number>) => {
      set(next);
      show('Explore');
      say('Plate updated · diary unchanged');
    },
  };
  const plans = data.plates ?? [];
  function option(dish: Choice) {
    const reason = recommended.find((r) => r.dish.id === dish.id)?.reason;
    const privateItem = dish.estimate.confidence === 'personal label';
    const warning = conflict(dish, data.profile);
    return (
      <div className="menu-dish" key={dish.id}>
        <div className="dish-open">
          <Thumbnail dish={dish} />
          <span>
            <strong>{dish.name}</strong>
            <small>
              {warning ||
                (privateItem
                  ? 'Your label'
                  : reason && reason !== 'On this menu.'
                    ? reason
                    : dietLabels[dish.diet])}
            </small>
          </span>
        </div>
        <button
          className="round quick-log"
          aria-label={(chosen[dish.id] ? 'Remove ' : 'Add ') + dish.name}
          aria-pressed={!!chosen[dish.id]}
          onClick={() => set({ ...chosen, [dish.id]: chosen[dish.id] ? 0 : startingPortion(dish, data) })}
        >
          <Icon name={chosen[dish.id] ? 'tick' : 'plus'} size={18} />
        </button>
      </div>
    );
  }
  return (
    <main className="phase4 plate-builder" id="content" tabIndex={-1}>
      <header className="phase-heading">
        <div>
          <p className="eyeline">
            {menu.status === 'historical-sample' || today > menu.validThrough ? 'Archive · ' : ''}
            {dateLabel(date)} · {date.slice(0, 4)}
          </p>
          <h1>Build my plate</h1>
        </div>
        <button className="round" aria-label="Close plate builder" onClick={cancel}>
          <Icon name="close" />
        </button>
      </header>
      <div className="filter-strip" aria-label="Meal choices">
        {slots.map((s) => (
          <button
            key={s.meal.id}
            aria-pressed={s.meal.id === meal}
            onClick={() => {
              select(s.meal.id);
              say('');
            }}
          >
            {s.meal.label}
          </button>
        ))}
      </div>
      <div className="mode-line">
        {(['Explore', 'Compare', 'My usual'] as const).map((m) => (
          <button
            key={m}
            aria-pressed={m === mode}
            onClick={() => {
              show(m);
              say('');
            }}
          >
            {m}
          </button>
        ))}
      </div>
      {mode === 'Compare' ? (
        <Comparison key={meal} {...shared} />
      ) : mode === 'My usual' ? (
        <Usual {...shared} remove={(id) => savePlans(plans.filter((p) => p.id !== id))} />
      ) : (
        <div className="plate-layout">
          <section className="plate-selection">
            <div className="heading">
              <h2>{picked.length ? 'Your plate' : 'Explore your plate'}</h2>
              {!!picked.length && (
                <button
                  className="phase-button"
                  onClick={() => {
                    savePlans([
                      {
                        id: crypto.randomUUID(),
                        date: today,
                        meal: meal ?? 'outside food',
                        lines: snapshot(picked),
                      },
                      ...plans,
                    ]);
                    say('Saved in My usual');
                  }}
                >
                  Save plate
                </button>
              )}
            </div>
            <small role="status">{message}</small>
            {!picked.length && <p>Select foods to try portions and compare with your diary.</p>}
            {picked.map(({ dish, portions }) => {
              const basis = dish.estimate.servingGrams;
              const adjust = (n: number) => set({ ...chosen, [dish.id]: n });
              const saved = servings.find((s) => s.id === dish.id);
              return (
                <article key={dish.id} className="pick">
                  <Thumbnail dish={dish} />
                  <div>
                    <strong>{dish.name}</strong>
                    <small>
                      {weightText(basis, portions)}
                      {saved && saved.measure.unit !== 'g' && basis
                        ? ' · ' +
                          Number(((basis * portions) / saved.measure.grams).toFixed(2)) +
                          ' × ' +
                          saved.measure.unit
                        : ''}
                    </small>
                  </div>
                  <button aria-label={'Take off ' + dish.name} onClick={() => adjust(0)}>
                    <Icon name="close" size={18} />
                  </button>
                  {basis ? (
                    <input
                      aria-label={dish.name + ' grams'}
                      type="range"
                      min={Math.min(1, portions * basis)}
                      max={Math.max(400, basis * 3, Math.ceil((basis * portions) / 100) * 100)}
                      step="any"
                      value={basis * portions}
                      onChange={(e) => adjust(Math.max(1, Math.round(+e.target.value)) / basis)}
                    />
                  ) : (
                    <Portion value={portions} set={adjust} />
                  )}
                  {basis && (
                    <MeasurePicker
                      short
                      id={dish.id}
                      basis={basis}
                      set={adjust}
                      servings={servings}
                      remember={remember}
                    />
                  )}
                  <Evidence short estimate={dish.estimate} name={dish.originalName} />
                </article>
              );
            })}
            {picked.length > 0 && (
              <>
                <Projection {...{ picked, data, today }} />
                <button className="primary" onClick={() => done(picked)}>
                  Log plate for today <Icon name="arrow" />
                </button>
                <small>Diary · {today} IST</small>
              </>
            )}
          </section>
          <section className="plate-options">
            <h2>Available dishes</h2>
            {!available.length ? (
              <p>No campus dishes listed for this date.</p>
            ) : (
              <small>Names and diet labels only. Confirm ingredients with staff.</small>
            )}
            {available.map(option)}
            {privateChoices.length > 0 && (
              <details>
                <summary>My outside foods</summary>
                {privateChoices.map(option)}
              </details>
            )}
            {recommended.length > 0 && (
              <details className="why">
                <summary>Why these options?</summary>
                {recommended.slice(0, 3).map(({ dish, reason }) => (
                  <p key={dish.id}>
                    <strong>{dish.name}</strong> · {reason}{' '}
                    {contribution(dish, data, startingPortion(dish, data), today)}
                  </p>
                ))}
              </details>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
