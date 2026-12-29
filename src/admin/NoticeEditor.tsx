import { useState } from 'react';
import type { MenuDraft } from '../domain/menu-import.ts';

export function NoticeEditor({
  draft,
  setDraft,
}: {
  draft: MenuDraft;
  setDraft: (draft: MenuDraft) => void;
}) {
  const [date, setDate] = useState('');
  const [kind, setKind] = useState<'closure' | 'special'>('closure');
  const [text, setText] = useState('');
  const [meal, setMeal] = useState('');
  const [startsAt, setStart] = useState('');
  const [endsAt, setEnd] = useState('');
  const validDate = Boolean(date && date >= draft.validFrom && date <= draft.validThrough);
  return (
    <section className="phase-card">
      <h2>Dated changes</h2>
      <p>
        A closure cancels all service. Enter dated dish rows for a special menu, or change just the service
        hours below.
      </p>
      <label>
        Exception date
        <input
          type="date"
          min={draft.validFrom}
          max={draft.validThrough}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      <div className="admin-grid">
        <label>
          Notice type
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value === 'closure' ? 'closure' : 'special')}
          >
            <option value="closure">Closure</option>
            <option value="special">Special menu</option>
          </select>
        </label>
        <label>
          Student notice
          <input maxLength={180} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      </div>
      <button
        className="phase-button"
        disabled={!validDate || !text.trim()}
        onClick={() => {
          setDraft({ ...draft, notices: { ...draft.notices, [date]: { kind, text } } });
          setText('');
        }}
      >
        Save notice in draft
      </button>
      <ul className="admin-list">
        {Object.entries(draft.notices ?? {})
          .sort()
          .map(([day, notice]) => (
            <li key={day}>
              <span>
                {day} · {notice.kind} · {notice.text}
              </span>
              <button
                className="phase-button"
                onClick={() => {
                  const notices = { ...draft.notices };
                  delete notices[day];
                  setDraft({ ...draft, notices });
                }}
              >
                Remove notice
              </button>
            </li>
          ))}
      </ul>
      <div className="admin-grid">
        <label>
          Meal for time override
          <select value={meal} onChange={(e) => setMeal(e.target.value)}>
            <option value="">Choose meal</option>
            {draft.meals.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Override start
          <input type="time" value={startsAt} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          Override end
          <input type="time" value={endsAt} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      <button
        className="phase-button"
        disabled={!validDate || !meal || !startsAt || !endsAt || startsAt === endsAt}
        onClick={() => {
          setDraft({
            ...draft,
            timeOverrides: {
              ...draft.timeOverrides,
              [date]: { ...draft.timeOverrides?.[date], [meal]: { startsAt, endsAt } },
            },
          });
        }}
      >
        Save hours in draft
      </button>
      <ul className="admin-list">
        {Object.entries(draft.timeOverrides ?? {})
          .sort()
          .flatMap(([day, slots]) =>
            Object.entries(slots).map(([id, times]) => (
              <li key={day + id}>
                <span>
                  {day} · {id} · {times.startsAt}–{times.endsAt}
                </span>
                <button
                  className="phase-button"
                  onClick={() => {
                    const timeOverrides = { ...draft.timeOverrides };
                    const nextSlots = { ...slots };
                    delete nextSlots[id];
                    if (Object.keys(nextSlots).length) timeOverrides[day] = nextSlots;
                    else delete timeOverrides[day];
                    setDraft({ ...draft, timeOverrides });
                  }}
                >
                  Remove hours
                </button>
              </li>
            )),
          )}
      </ul>
    </section>
  );
}
