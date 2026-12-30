import { useState } from 'react';
import { privateFood } from '../domain/servings.ts';
import type { PrivateFood } from '../domain/servings.ts';
import type { DiaryEntry } from '../storage/dining.ts';
import { nutrientKeys } from '../domain/nutrition.ts';
import { nutrientLabels } from './Progress.tsx';
import { Portion } from './Detail.tsx';

export function Outside({
  foods,
  entries,
  date,
  update,
  log,
}: {
  foods: PrivateFood[];
  entries: DiaryEntry[];
  date: string;
  update: (foods: PrivateFood[]) => void;
  log: (food: PrivateFood, portions: number) => void;
}) {
  const [draft, edit] = useState<PrivateFood | null>();
  const [error, report] = useState('');
  const [count, change] = useState<Record<string, number>>({});
  const recent = new Set(
    entries
      .slice()
      .reverse()
      .map((e) => e.dishId),
  );
  const library = new Map(foods.map((f) => [f.id, f]));
  const ordered = [...new Set([...recent, ...library.keys()])].flatMap((id) => library.get(id) ?? []);
  return (
    <section className="outside">
      <div className="heading">
        <h2>Outside food</h2>
        <button
          className="phase-button"
          onClick={() => {
            edit(null);
            report('');
          }}
        >
          + Add food
        </button>
      </div>
      {draft !== undefined ? (
        <form
          key={draft?.id ?? 'new'}
          onSubmit={(e) => {
            e.preventDefault();
            const input = new FormData(e.currentTarget);
            const result = privateFood.safeParse({
              id: draft?.id ?? 'private:' + crypto.randomUUID(),
              name: input.get('name'),
              estimate: {
                confidence: 'personal label',
                source: null,
                servingGrams: Number(input.get('weight')),
                values: Object.fromEntries(
                  nutrientKeys.map((k) => [k, input.get(k) === '' ? null : Number(input.get(k))]),
                ),
              },
            });
            if (!result.success) {
              report('Check the food name, weight and nutrition label.');
              return;
            }
            update([result.data, ...foods.filter((f) => f.id !== result.data.id)]);
            edit(undefined);
          }}
        >
          <p>Private to this device. Enter the label for one serving. Leave missing macros blank.</p>
          <label>
            Food name
            <input name="name" maxLength={100} required defaultValue={draft?.name} />
          </label>
          <div className="label-fields">
            <label>
              Serving (g)
              <input
                type="number"
                name="weight"
                min="0.1"
                max="10000"
                step="any"
                required
                defaultValue={draft?.estimate.servingGrams}
              />
            </label>
            {nutrientKeys.map((k) => (
              <label key={k}>
                {nutrientLabels[k]} ({k === 'kcal' ? 'kcal' : 'g'})
                <input
                  type="number"
                  required={k === 'kcal'}
                  min="0"
                  step="any"
                  name={k}
                  defaultValue={draft?.estimate.values[k] ?? ''}
                />
              </label>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="measure-actions">
            <button className="primary">Save food</button>
            <button type="button" onClick={() => edit(undefined)}>
              Cancel
            </button>
            {draft && (
              <button
                type="button"
                className="remove-entry"
                onClick={() => {
                  if (confirm('Remove this saved food? Diary entries will stay.')) {
                    update(foods.filter((f) => f.id !== draft.id));
                    edit(undefined);
                  }
                }}
              >
                Delete food
              </button>
            )}
          </div>
        </form>
      ) : (
        ordered.length > 0 && (
          <details open className="food-library">
            <summary>Saved labels · recent first</summary>
            {ordered.map((f) => (
              <article key={f.id}>
                <strong>{f.name}</strong>{' '}
                <small>
                  {f.estimate.servingGrams} g · {f.estimate.values.kcal} kcal per serving
                </small>
                <div className="measure-actions">
                  <Portion value={count[f.id] ?? 1} set={(n) => change({ ...count, [f.id]: n })} />
                  <button
                    onClick={() => {
                      edit(f);
                      report('');
                    }}
                  >
                    Edit food
                  </button>
                  <button className="phase-button" onClick={() => log(f, count[f.id] ?? 1)}>
                    Log
                  </button>
                </div>
              </article>
            ))}
            <small>Logging to {date} · your diary</small>
          </details>
        )
      )}
    </section>
  );
}
