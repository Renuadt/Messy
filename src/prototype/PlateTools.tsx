import { useState } from 'react';
import {
  compare,
  conflict,
  contribution,
  memory,
  restorePlate,
  sourceKind,
  startingPortion,
  suggestions,
} from '../domain/mentor.ts';
import type { Choice, Picked } from '../domain/mentor.ts';
import type { Dining, SavedPlate, DiaryEntry } from '../storage/dining.ts';
import { nutrientKeys, nutritionTotals } from '../domain/nutrition.ts';
import { Food } from './Art.tsx';
import { nutrientLabels, nutrientValue } from './Progress.tsx';
import { weightText } from './Measures.tsx';

export function Thumbnail({ dish }: { dish: Choice }) {
  return dish.estimate.confidence === 'personal label' ? (
    <span className="label-mark">{dish.name[0]}</span>
  ) : (
    <Food dish={dish} thumbnail />
  );
}

type Tools = {
  items: Choice[];
  data: Dining;
  today: string;
  favorites: string[];
  chosen: Record<string, number>;
  apply: (record: Record<string, number>) => void;
};

export function Comparison({ items, data, today, favorites, chosen, apply }: Tools) {
  const [a, setA] = useState(items.find((d) => chosen[d.id])?.id ?? items[0]?.id);
  const [b, setB] = useState(
    items.find((d) => d.id !== a && !conflict(d, data.profile) && !chosen[d.id])?.id ??
      items.find((d) => d.id !== a)?.id,
  );
  const [sizes, resize] = useState<Record<string, number>>({});
  function side(dish: Choice): Picked {
    return { dish, portions: sizes[dish.id] ?? (chosen[dish.id] || startingPortion(dish, data)) };
  }
  if (items.length < 2) return <p>Two available foods are needed to compare portions.</p>;
  const left = side(items.find((d) => d.id === a)!),
    right = side(items.find((d) => d.id === b)!);
  const rows = compare(left, right);
  const reason = suggestions([right.dish], data.profile, favorites, data.entries)[0]?.reason;
  const warning = conflict(right.dish, data.profile);
  const goalRow = rows.find(
    (r) => data.profile?.goals[r.key] && r.delta !== null && Math.abs(r.delta) >= 0.1,
  );

  return (
    <section className="compare">
      <h2>Compare portions</h2>
      <div className="pair">
        {[left, right].map(({ dish, portions }, idx) => (
          <div key={idx}>
            <Thumbnail dish={dish} />
            <select
              aria-label={idx ? 'Alternative food' : 'Original food'}
              value={dish.id}
              onChange={(e) => (idx ? setB : setA)(e.target.value)}
            >
              {items.map((d) => (
                <option key={d.id} value={d.id} disabled={d.id === (idx ? a : b)}>
                  {d.name}
                </option>
              ))}
            </select>
            <small>
              {sourceKind(dish.originalName, dish.estimate)} ·{' '}
              <b>{weightText(dish.estimate.servingGrams, portions)}</b>
            </small>
            <input
              aria-label={'Portions of ' + dish.name}
              type="range"
              min="0.25"
              step="0.25"
              max={Math.max(4, portions)}
              value={portions}
              onChange={(e) => resize({ ...sizes, [dish.id]: +e.target.value })}
            />
            <small>
              {conflict(dish, data.profile) ||
                (data.profile?.diet && data.profile.diet !== 'any'
                  ? 'Matches diet label'
                  : 'No listed conflict')}
            </small>
          </div>
        ))}
      </div>
      <div className="difference">
        {rows.map((r) => (
          <div key={r.key}>
            <strong>{nutrientValue(r.left, r.key === 'kcal' ? 'kcal' : 'g')}</strong>
            <span>
              {nutrientLabels[r.key]}
              <small>
                {r.delta === null
                  ? 'Incomplete'
                  : (r.delta > 0 ? '+' : '') +
                    Number(r.delta.toFixed(1)) +
                    (r.key === 'kcal' ? ' kcal' : ' g')}
              </small>
            </span>
            <strong>{nutrientValue(r.right, r.key === 'kcal' ? 'kcal' : 'g')}</strong>
          </div>
        ))}
      </div>
      <small>
        Difference for the right serving · — means unknown. Based on names and menu labels. Confirm
        ingredients with staff.
      </small>
      <p>
        <b>{right.dish.name}</b> ·{' '}
        {warning || (right.dish.estimate.confidence === 'personal label' ? 'From your own labels.' : reason)}{' '}
        {contribution(right.dish, data, right.portions, today)}
      </p>
      {!warning && goalRow && (
        <p>
          For your {nutrientLabels[goalRow.key].toLowerCase()} tracking, the right portion has about{' '}
          {Number(Math.abs(goalRow.delta!).toFixed(1))} {goalRow.key === 'kcal' ? 'kcal' : 'g'}{' '}
          {goalRow.delta! > 0 ? 'more' : 'less'} than the left.
        </p>
      )}
      <button
        className="primary"
        onClick={() => apply({ ...chosen, [left.dish.id]: 0, [right.dish.id]: right.portions })}
      >
        {chosen[left.dish.id] ? 'Swap for ' : chosen[right.dish.id] ? 'Update ' : 'Add '}
        {right.dish.name}
      </button>
      {!!chosen[right.dish.id] && <small>Replaces the existing quantity of {right.dish.name}.</small>}
    </section>
  );
}

export function Usual({ items, data, apply, remove }: Tools & { remove: (id: string) => void }) {
  const { recent, usual } = memory(data.entries);
  function replay(lines: SavedPlate['lines'], label: string, removeId?: string) {
    const restored = restorePlate(lines, items, data.profile);
    return (
      <article className="repeat">
        <div className="food-stack">
          {lines
            .slice(0, 2)
            .map((line) =>
              line.dishId.startsWith('private:') ? null : (
                <Food dish={{ name: line.name }} key={line.dishId} thumbnail />
              ),
            )}
        </div>
        <div>
          <small>{label}</small>
          <strong>{lines.map((l) => l.name).join(' + ')}</strong>
          <small>{lines.map((l) => weightText(l.basis, l.portions)).join(' · ')}</small>
          {!restored && <small>Unavailable for this selection, or a preference or serving changed.</small>}
        </div>
        <div>
          {restored && (
            <button className="phase-button" onClick={() => apply(restored)}>
              Use plate
            </button>
          )}
          {removeId && (
            <button className="delete-plan" onClick={() => remove(removeId)}>
              Delete
            </button>
          )}
        </div>
      </article>
    );
  }
  const line = (e: DiaryEntry) => ({
    name: e.name,
    dishId: e.dishId,
    basis: e.estimate.servingGrams,
    portions: e.portions,
  });
  return (
    <section className="usual">
      <h2>My usual</h2>
      <p>Use a plate to replace this preview. Your diary stays unchanged.</p>
      {data.plates?.length ? (
        <>
          <h3>Saved plates</h3>
          {data.plates.map((p) => (
            <div key={p.id}>{replay(p.lines, p.date + ' · ' + p.meal, p.id)}</div>
          ))}
        </>
      ) : (
        <small>Save a selection in Explore to reuse it here.</small>
      )}
      {usual.length > 0 && (
        <>
          <h3>Frequent portions</h3>
          {usual.slice(0, 5).map(({ entry, times }) => (
            <div key={entry.id}>{replay([line(entry)], times + ' logs · ' + entry.date)}</div>
          ))}
        </>
      )}
      <h3>Recent plates</h3>
      {!recent.length && <p>Your first log will appear here.</p>}
      {recent.slice(0, 10).map(({ items: group, times }) => (
        <div key={group[0]!.id}>
          {replay(group.map(line), group[0]!.date + (times > 1 ? ' · ' + times + ' times' : ''))}
        </div>
      ))}
    </section>
  );
}

export function Projection({ picked, data, today }: { picked: Picked[]; data: Dining; today: string }) {
  const totals = nutritionTotals(picked.map((p) => ({ estimate: p.dish.estimate, portions: p.portions })));
  const logged = nutritionTotals(data.entries.filter((e) => e.date === today));
  const [key, choose] = useState<(typeof nutrientKeys)[number]>('kcal');
  const unit = key === 'kcal' ? 'kcal' : 'g';
  const goal = data.profile?.goals[key];
  const ceiling = Math.max(1, goal ?? 0, totals.values[key] ?? 0, logged.values[key] ?? 0);
  return (
    <div className="projection">
      <div className="lens">
        {nutrientKeys.map((k) => (
          <button key={k} aria-pressed={key === k} onClick={() => choose(k)}>
            <small>{nutrientLabels[k]}</small>
            <strong key={totals.values[k]}>
              {nutrientValue(totals.values[k], k === 'kcal' ? 'kcal' : 'g')}
            </strong>
            <small>
              {totals.known[k]}/{totals.count} known
            </small>
          </button>
        ))}
      </div>
      {[totals, logged].map((t, i) => (
        <div className="barline" key={i}>
          <span>{i ? 'Logged' : 'Plate'}</span>
          <div>
            {t.values[key] !== null && (
              <i style={{ transform: 'scaleX(' + t.values[key]! / ceiling + ')' }} />
            )}
          </div>
          <b>
            {!t.count
              ? 'No logs'
              : t.values[key] === null
                ? 'Unknown'
                : nutrientValue(t.values[key], unit) + (t.known[key] < t.count ? ' · partial' : '')}
          </b>
        </div>
      ))}
      <small>
        {goal ? 'Your ' + nutrientLabels[key].toLowerCase() + ' goal · ' + goal + ' ' + unit + ' · ' : ''}
        Plate is projected only. {totals.missing || logged.missing ? 'Missing values excluded.' : ''}
      </small>
    </div>
  );
}

export function MessMemory({ entries }: { entries: DiaryEntry[] }) {
  const [term, setTerm] = useState('');
  const [open, expand] = useState(false);
  const sorted = [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date));
  if (!entries.length) return null;
  return (
    <details className="memory" onToggle={(e) => expand(e.currentTarget.open)}>
      <summary>Mess memory · {entries.length} logs</summary>
      <input
        type="search"
        placeholder="Find a past dish"
        aria-label="Search diary history"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
      <div className="history-list">
        {open && term && !sorted.some((e) => e.name.toLowerCase().includes(term.trim().toLowerCase())) && (
          <p>No matching logs.</p>
        )}
        {open &&
          sorted
            .filter((e) => e.name.toLowerCase().includes(term.trim().toLowerCase()))
            .map((e) => (
              <article key={e.id}>
                {!e.dishId.startsWith('private:') && <Food dish={e} thumbnail />}
                <small>
                  {e.date} · {e.meal} · {weightText(e.estimate.servingGrams, e.portions)}
                </small>
                <strong>
                  {e.name}
                  {e.rating ? ' · ' + e.rating + '/5' : ''}
                </strong>
                {e.note && <p>{e.note}</p>}
              </article>
            ))}
      </div>
    </details>
  );
}
