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
        onClick={() => set(value - 0.5)}
        aria-label="Decrease portion"
      >
        <Icon name="minus" size={17} />
      </button>
      <b key={value} aria-live="polite">
        {value}
      </b>
      <button
        type="button"
        disabled={value >= 6}
        onClick={() => set(value + 0.5)}
        aria-label="Increase portion"
      >
        <Icon name="plus" size={17} />
      </button>
    </div>
  );
}

export function Detail({
  dish,
  favorite,
  close,
  toggle,
  log,
}: {
  dish: Dish;
  favorite: boolean;
  close: () => void;
  toggle: () => void;
  log: (count: number) => void;
}) {
  const [count, setCount] = useState(1);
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
              {dish.estimate.servingGrams && (
                <small>· {dish.estimate.servingGrams * count} g reference</small>
              )}
            </span>
            <Portion value={count} set={setCount} />
          </div>
          <h2>Nutrition</h2>
          <div className="detail-estimates">
            {nutrientKeys.map((key) => (
              <div key={key}>
                <small>{nutrientLabels[key]}</small>
                <b>{nutrientValue(values[key], key === 'kcal' ? 'kcal' : 'g')}</b>
              </div>
            ))}
          </div>
          {source ? (
            <p>
              <small>
                {dish.estimate.confidence === 'measured'
                  ? 'Measured values'
                  : dish.estimate.confidence === 'recipe estimate'
                    ? 'Recipe estimate'
                    : 'Sourced reference'}
                . <a href={source.url}>{source.name}</a>
              </small>
            </p>
          ) : (
            <p>
              <small>Nutrition and portion weight are unknown for this dish.</small>
            </p>
          )}
          <button className="primary log" onClick={() => log(count)}>
            Log for today <Icon name="arrow" />
          </button>
        </section>
      </div>
    </dialog>
  );
}
