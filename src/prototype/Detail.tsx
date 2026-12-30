import { sourceKind } from '../domain/mentor.ts';
import { MeasurePicker, weightText, defaultRatio } from './Measures.tsx';
import type { ServingProps } from './Measures.tsx';
import { resolveFoodImage } from './food-catalog.ts';
import { useEffect, useRef, useState } from 'react';
import { nutritionTotals, nutrientKeys } from '../domain/nutrition.ts';
import { Flourish, Food, Icon } from './Art.tsx';
import { nutrientLabels, nutrientValue } from './Progress.tsx';
import { dietLabels, mealName } from './sample.ts';
import type { Dish } from './sample.ts';

export function Portion({ value, set }: { value: number; set: (value: number) => void }) {
  return (
    <div className="stepper">
      <button
        type="button"
        disabled={value <= 0.5}
        onClick={() => set(Math.max(0.5, value - 0.5))}
        aria-label="Decrease portion"
      >
        <Icon name="minus" size={17} />
      </button>
      <b key={value} aria-live="polite">
        {Number(value.toFixed(3))}
      </b>
      <button
        type="button"
        disabled={value >= 6}
        onClick={() => set(Math.min(6, value + 0.5))}
        aria-label="Increase portion"
      >
        <Icon name="plus" size={17} />
      </button>
    </div>
  );
}

export function Detail({
  today,
  servings,
  remember,
  dish,
  favorite,
  close,
  toggle,
  log,
}: {
  today: string;
  dish: Dish;
  favorite: boolean;
  close: () => void;
  toggle: () => void;
  log: (count: number) => void;
} & ServingProps) {
  const [count, setCount] = useState(() => defaultRatio(dish.id, dish.estimate.servingGrams, servings));
  const [values, source] = [
    nutritionTotals([{ estimate: dish.estimate, portions: count }]).values,
    dish.estimate.source,
  ];
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    const previousOverflow = document.documentElement.style.overflow;
    element.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      element.close();
      document.documentElement.style.overflow = previousOverflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={'detail ' + dish.color}
      aria-labelledby="dish-name"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="detail-inner">
        <div className="dish-photo">
          <div className="detail-nav">
            <button className="round" aria-label="Back" onClick={close}>
              <Icon name="back" />
            </button>
            <b>{mealName(dish.meal)}</b>
            <button className="round" aria-label="Save dish" aria-pressed={favorite} onClick={toggle}>
              <Icon name="saved" filled={favorite} />
            </button>
          </div>
          <div className="plate">
            <Flourish />
            <Food dish={dish} priority />
          </div>
        </div>
        <section className="sheet phase4">
          <h1 id="dish-name">{dish.name}</h1>
          {resolveFoodImage(dish.imageKey ?? dish.name)?.category && (
            <small>Representative category photo</small>
          )}
          <p>{dietLabels[dish.diet]} · Check ingredients with dining staff if you have restrictions.</p>
          <div className="quantity">
            <span>
              Portion{' '}
              {dish.estimate.servingGrams && <small>· {weightText(dish.estimate.servingGrams, count)}</small>}
            </span>
            <Portion value={count} set={setCount} />
          </div>
          {dish.estimate.servingGrams && (
            <MeasurePicker
              id={dish.id}
              basis={dish.estimate.servingGrams}
              set={setCount}
              servings={servings}
              remember={remember}
            />
          )}
          <h2>Nutrition</h2>
          {dish.estimate.confidence !== 'unknown' && (
            <div className="detail-estimates">
              {nutrientKeys.map((key) => (
                <div key={key}>
                  <small>{nutrientLabels[key]}</small>
                  <b>{nutrientValue(values[key], key === 'kcal' ? 'kcal' : 'g')}</b>
                </div>
              ))}
            </div>
          )}
          {source && dish.estimate.confidence !== 'unknown' ? (
            <details className="evidence">
              <summary>
                {sourceKind(dish.originalName, dish.estimate)} · per {dish.estimate.servingGrams} g · campus
                portions vary
              </summary>
              <small>
                {dish.estimate.confidence === 'measured'
                  ? 'Measured values'
                  : dish.estimate.confidence === 'recipe estimate'
                    ? 'Recipe estimate'
                    : 'Sourced reference'}
                . <a href={source.url}>{source.name}</a>
              </small>
            </details>
          ) : (
            <p>
              <small>
                No reliable estimate yet. Log a portion to keep it in your diary without adding calories or
                macros to your totals.
              </small>
            </p>
          )}
          <button className="primary log" onClick={() => log(count)}>
            Log · {today} <Icon name="arrow" />
          </button>
        </section>
      </div>
    </dialog>
  );
}
