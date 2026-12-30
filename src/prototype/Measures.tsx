import { sourceKind } from '../domain/mentor.ts';
import { useState } from 'react';
import type { Dining, DiaryEntry } from '../storage/dining.ts';
import { portionRatio } from '../domain/servings.ts';
import type { Measure } from '../domain/servings.ts';
export type Serving = NonNullable<Dining['servings']>[number];
export type ServingProps = { servings: Serving[]; remember: (id: string, s?: Serving) => void };
export function defaultRatio(id: string, basis: number | null, servings: Serving[]) {
  const saved = servings.find((s) => s.id === id);
  if (!basis || !saved) return 1;
  const ratio = portionRatio(saved.amount, saved.measure, basis);
  return ratio <= 100000 ? ratio : 1;
}
export function MeasurePicker({
  short,
  id,
  basis,
  set,
  servings,
  remember,
}: { short?: boolean; id: string; basis: number; set: (value: number) => void } & ServingProps) {
  const saved = servings.find((s) => s.id === id);
  const [unit, unitTo] = useState<Measure['unit']>(saved?.measure.unit ?? 'g');
  const [grams, weight] = useState(saved && saved.measure.unit !== 'g' ? String(saved.measure.grams) : '');
  const [amount, change] = useState(String(saved?.amount ?? basis));
  const measure = { unit, grams: unit === 'g' ? 1 : Number(grams) };
  let ratio = 0;
  try {
    ratio = portionRatio(Number(amount), measure, basis);
  } catch {
    /* incomplete input */
  }
  const valid = ratio > 0 && ratio <= 100000 && Number(amount) <= 10000;
  const [notice, message] = useState('');
  return (
    <details className="measure" onChange={() => message('')}>
      <summary>{short ? 'Portion' : 'Adjust grams or household measure'}</summary>
      <div className="label-fields">
        <label>
          Quantity
          <input type="number" min="0" step="any" value={amount} onChange={(e) => change(e.target.value)} />
        </label>
        <label>
          Unit
          <select
            value={unit}
            onChange={(e) => {
              unitTo(e.target.value as Measure['unit']);
              weight('');
              change('');
            }}
          >
            {['g', 'piece', 'bowl', 'cup'].map((u) => (
              <option key={u} value={u}>
                {u === 'g' ? 'Grams' : u}
              </option>
            ))}
          </select>
        </label>
        {unit !== 'g' && (
          <label>
            Grams per {unit}
            <input
              type="number"
              min="0.1"
              step="any"
              value={grams}
              onChange={(e) => weight(e.target.value)}
            />
          </label>
        )}
      </div>
      <small>
        {valid
          ? 'Total · ' + Number((basis * ratio).toFixed(2)) + ' g'
          : 'Enter a positive amount and weight up to 10,000 g.'}
      </small>
      <div className="measure-actions">
        <button
          type="button"
          className="phase-button"
          disabled={!valid}
          onClick={() => {
            set(ratio);
            message('Applied');
          }}
        >
          Apply
        </button>
        <button
          type="button"
          className="phase-button"
          disabled={!valid}
          onClick={() => {
            remember(id, { id, measure, amount: Number(amount) });
            set(ratio);
            message('Saved for quick logging');
          }}
        >
          Use & save
        </button>
        {saved && (
          <button
            type="button"
            onClick={() => {
              remember(id);
              set(1);
              message('Reset to reference');
            }}
          >
            Reset
          </button>
        )}
      </div>
      <small role="status">{notice}</small>
    </details>
  );
}
export function weightText(basis: number | null, ratio: number) {
  return basis ? Number((basis * ratio).toFixed(2)) + ' g' : Number(ratio.toFixed(2)) + ' × portion';
}
export function Evidence({
  estimate,
  name,
  short,
}: {
  short?: boolean;
  name: string;
  estimate: DiaryEntry['estimate'];
}) {
  if (estimate.confidence === 'unknown')
    return <small>No sourced values · excluded from nutrition totals.</small>;
  return (
    <details className="evidence">
      <summary>
        {short ? 'Source' : sourceKind(name, estimate) + ' · per ' + estimate.servingGrams + ' g'}
      </summary>
      {short && (
        <p>
          {sourceKind(name, estimate)} · per {estimate.servingGrams} g
        </p>
      )}
      {estimate.source ? (
        <>
          <a href={estimate.source.url}>{estimate.source.name}</a>
          <p>Reference weights may differ from campus portions.</p>
        </>
      ) : (
        <p>From your private label entry. Blank nutrients are unknown.</p>
      )}
      <small>
        {Object.entries(estimate.values)
          .map(([k, v]) => k + ' ' + (v === null ? 'unknown' : v + (k === 'kcal' ? '' : ' g')))
          .join(' · ')}
      </small>
    </details>
  );
}
