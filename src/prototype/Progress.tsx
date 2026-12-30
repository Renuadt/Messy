import { nutrientKeys } from '../domain/nutrition.ts';
import type { Nutrients } from '../domain/nutrition.ts';
import type { Profile } from '../storage/dining.ts';
import { Icon } from './Art.tsx';

export const nutrientLabels = { kcal: 'Energy', protein: 'Protein', carbs: 'Carbs', fat: 'Fat' };
export const nutrientValue = (value: number | null, unit: string) =>
  value === null ? '—' : '~' + Math.round(value).toLocaleString('en-IN') + ' ' + unit;

export function Progress({
  values,
  missing,
  goals = {},
  open,
}: {
  values: Nutrients;
  missing: number;
  goals?: Profile['goals'];
  open?: () => void;
}) {
  const energyGoal = goals.kcal;
  const percent = energyGoal && values.kcal !== null ? Math.min(100, (values.kcal / energyGoal) * 100) : 0;
  return (
    <section className="progress diary-progress">
      <div className="heading">
        <h2>Daily nutrition</h2>
        {open && (
          <button onClick={open}>
            Diary <Icon name="up" size={16} />
          </button>
        )}
      </div>
      <div className="summary">
        <div className="ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="51" pathLength="100" />
            <circle
              cx="60"
              cy="60"
              r="51"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={100 - percent}
            />
          </svg>
          <strong>{values.kcal === null ? '—' : '~' + Math.round(values.kcal)}</strong>
          <span>{values.kcal === null ? 'No estimate' : missing ? 'kcal · partial' : 'kcal logged'}</span>
        </div>
        <div>
          {energyGoal && <b>Your goal · {energyGoal.toLocaleString('en-IN')} kcal</b>}
          <div className="macros">
            {nutrientKeys.slice(1).map((key) => {
              const target = goals[key];
              return (
                <div key={key} className={key}>
                  <span>{nutrientLabels[key]}</span>
                  <strong>{nutrientValue(values[key], 'g')}</strong>
                  {target && values[key] !== null && (
                    <>
                      <div className="track">
                        <div style={{ transform: 'scaleX(' + Math.min(values[key] / target, 1) + ')' }} />
                      </div>
                      <small>of {target} g</small>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <small>
        {missing && nutrientKeys.every((key) => values[key] === null)
          ? 'Nutrition unavailable for all logged dishes.'
          : missing
            ? 'Partial estimates · ' + missing + ' with unknown nutrition'
            : values.kcal !== null
              ? 'Estimates from logged meals'
              : 'Nutrition appears when you log a dish with an estimate.'}
      </small>
    </section>
  );
}
