import { MessMemory } from './PlateTools.tsx';
import { Outside } from './Outside.tsx';
import { Evidence, weightText } from './Measures.tsx';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { nutritionTotals } from '../domain/nutrition.ts';
import type { DiaryEntry, Profile } from '../storage/dining.ts';
import { Food, Icon } from './Art.tsx';
import { Portion } from './Detail.tsx';
import { nutrientValue, Progress } from './Progress.tsx';
import { mealName } from './sample.ts';

function EditEntry({
  entry,
  save,
  cancel,
}: {
  entry: DiaryEntry;
  save: (value: DiaryEntry) => void;
  cancel: () => void;
}) {
  const [draft, setDraft] = useState(entry);
  return (
    <form
      className="edit-entry"
      onSubmit={(event) => {
        event.preventDefault();
        const grams = new FormData(event.currentTarget).get('grams');
        save(
          grams && draft.estimate.servingGrams
            ? { ...draft, portions: Number(grams) / draft.estimate.servingGrams }
            : draft,
        );
      }}
    >
      <label>
        Date
        <input
          type="date"
          required
          value={draft.date}
          onChange={(event) => setDraft({ ...draft, date: event.target.value })}
        />
      </label>
      <div className="quantity">
        <span>Portions · {weightText(draft.estimate.servingGrams, draft.portions)}</span>
        <Portion value={draft.portions} set={(portions) => setDraft({ ...draft, portions })} />
      </div>
      {draft.estimate.servingGrams && (
        <label>
          Adjust total grams
          <input
            key={draft.portions}
            name="grams"
            required
            type="number"
            min="0.01"
            max="10000"
            step="any"
            defaultValue={Number((draft.portions * draft.estimate.servingGrams).toFixed(5))}
          />
        </label>
      )}
      <label>
        Rating
        <select
          value={draft.rating ?? ''}
          onChange={(event) => setDraft({ ...draft, rating: Number(event.target.value) || null })}
        >
          <option value="">Unrated</option>
          {[1, 2, 3, 4, 5].map((score) => (
            <option key={score} value={score}>
              {score} / 5
            </option>
          ))}
        </select>
      </label>
      <label>
        Personal note
        <textarea
          maxLength={240}
          value={draft.note}
          onChange={(event) => setDraft({ ...draft, note: event.target.value })}
        />
      </label>
      <div className="form-actions">
        <button className="primary">Save entry</button>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Planner({
  repeat,
  foods,
  update,
  log,
  entries,
  date,
  setDate,
  goals,
  save,
  remove,
  build,
}: {
  repeat: () => void;
  entries: DiaryEntry[];
  date: string;
  goals?: Profile['goals'];
  setDate: (value: string) => void;
  save: (entry: DiaryEntry) => void;
  remove: (id: string) => void;
  build: () => void;
} & Omit<ComponentProps<typeof Outside>, 'entries' | 'date'>) {
  const [editing, setEditing] = useState<string>();
  const current = entries.filter((entry) => entry.date === date);
  const meals = [...new Set(current.map((entry) => entry.meal))];
  return (
    <main className="phase4 diary" id="content" tabIndex={-1}>
      <header className="phase-heading">
        <div>
          <p className="eyeline">My nutrition · private</p>
          <h1>Meal diary</h1>
        </div>
        <button className="phase-button" onClick={build}>
          <Icon name="plus" /> Build a plate
        </button>
      </header>
      <label className="calendar-picker">
        Diary date · IST
        <input
          type="date"
          value={date}
          onChange={(event) => {
            if (event.target.value) setDate(event.target.value);
          }}
        />
      </label>
      <div className="plan-grid">
        <div>
          <Progress {...nutritionTotals(current)} goals={goals} />
          <div className="recap">
            <span>
              {current.length} {current.length === 1 ? 'food' : 'foods'} · {meals.length}{' '}
              {meals.length === 1 ? 'meal group' : 'meal groups'}
            </span>
            <button className="phase-button" onClick={repeat}>
              My usual ↗
            </button>
          </div>
          <MessMemory entries={entries} />
        </div>
        <div className="diary-meals">
          <Outside {...{ foods, entries, date, update, log }} />
          {!current.length && (
            <section className="phase-card">
              <h2>Nothing logged yet</h2>
              <p>Log a dish from the menu or build a plate.</p>
            </section>
          )}
          {meals.map((meal) => (
            <section className="phase-card" key={meal}>
              <h2>{mealName(meal)}</h2>
              {current
                .filter((entry) => entry.meal === meal)
                .map((entry) => {
                  const values = nutritionTotals([entry]).values;
                  return (
                    <article className="diary-entry" key={entry.id}>
                      <div className="menu-dish">
                        <div className="dish-open">
                          {entry.estimate.confidence === 'personal label' ? (
                            <span className="label-mark" aria-hidden="true">
                              {entry.name.slice(0, 1).toUpperCase()}
                            </span>
                          ) : (
                            <Food dish={entry} thumbnail />
                          )}
                          <span>
                            <strong>{entry.name}</strong>
                            <small>
                              {weightText(entry.estimate.servingGrams, entry.portions)} ·{' '}
                              {values.kcal === null
                                ? 'Energy unavailable'
                                : nutrientValue(values.kcal, 'kcal')}
                              {entry.rating ? ' · ' + entry.rating + '/5' : ''}
                            </small>
                          </span>
                        </div>
                        <button
                          className="phase-button"
                          aria-label={'Edit ' + entry.name}
                          onClick={() => setEditing(entry.id)}
                        >
                          Edit
                        </button>
                      </div>
                      <Evidence name={entry.name} estimate={entry.estimate} />
                      {entry.note && editing !== entry.id && <p className="entry-note">{entry.note}</p>}
                      {editing === entry.id && (
                        <>
                          <EditEntry
                            entry={entry}
                            save={(draft) => {
                              save(draft);
                              setEditing(undefined);
                            }}
                            cancel={() => setEditing(undefined)}
                          />
                          <button
                            type="button"
                            className="remove-entry"
                            onClick={() => {
                              if (window.confirm('Delete this diary entry?')) {
                                remove(entry.id);
                                setEditing(undefined);
                              }
                            }}
                          >
                            Delete entry
                          </button>
                        </>
                      )}
                    </article>
                  );
                })}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
