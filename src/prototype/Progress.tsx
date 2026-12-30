import { nutrientKeys } from '../domain/nutrition.ts';
import type { Nutrients } from '../domain/nutrition.ts';
import type { Profile } from '../storage/dining.ts';
import { Icon } from './Art.tsx';

export const nutrientLabels = { kcal: 'Energy', protein: 'Protein', carbs: 'Carbs', fat: 'Fat' };
export const nutrientValue = (value: number | null, unit: string) =>
  value === null
    ? '—'
    : '~' + value.toLocaleString('en-IN', { maximumFractionDigits: unit === 'g' ? 1 : 0 }) + ' ' + unit;

export function Progress({
  values,
  missing,
  known,
  count,
  goals = {},
  open,
  date,
}: {
  values: Nutrients;
  missing: number;
  known: Record<keyof Nutrients, number>;
  count: number;
  goals?: Profile['goals'];
  date?: string;
  open?: () => void;
}) {
  const energyGoal = goals.kcal;
  const percent = energyGoal && values.kcal !== null ? Math.min(100, (values.kcal / energyGoal) * 100) : 0;
  return (
    <section className="progress diary-progress">
      <div className="heading">
        <h2>Logged nutrition</h2>
        {open && (
          <button onClick={open}>
            Diary <Icon name="up" size={16} />
          </button>
        )}
      </div>
      {date && <small>Diary · {date} IST</small>}
      {!count || !Object.values(known).some(Boolean) ? (
        <div className="nutrition-empty">
          <strong>{count ? 'No estimates for these foods' : 'No foods logged yet'}</strong>
          <p>
            {count
              ? 'Your ' +
                count +
                ' logged ' +
                (count === 1 ? 'food is' : 'foods are') +
                ' saved. No nutrient values were available to add.'
              : 'Log a menu dish or a food label to see your energy, protein, carbs and fat.'}
          </p>
        </div>
      ) : (
        <>
          <div className="summary">
            <div className={energyGoal ? 'ring' : 'energy-total'}>
              {!!energyGoal && (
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
              )}
              <strong>{values.kcal === null ? '—' : '~' + Math.round(values.kcal)}</strong>
              <span>
                {values.kcal === null ? 'No estimate' : known.kcal < count ? 'kcal · partial' : 'kcal logged'}
              </span>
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
                      {count > 0 && (
                        <small>
                          {known[key]}/{count} known
                        </small>
                      )}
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
            {count > 0 && (
              <>
                Energy · {known.kcal}/{count} known.{' '}
              </>
            )}
            {missing ? 'Partial totals · missing values excluded.' : 'Estimates from your diary.'}
          </small>
        </>
      )}
    </section>
  );
}
