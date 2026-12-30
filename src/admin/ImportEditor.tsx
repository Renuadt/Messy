import { matchNutrition } from '../domain/nutrition.ts';
import { NoticeEditor } from './NoticeEditor.tsx';
import { ZodError } from 'zod';
import { useMemo, useState } from 'react';
import { compareMenus, makeSnapshot, rowResolver, sameLocation } from '../domain/menu-import.ts';
import type { ImportRow, MenuDraft, MenuSnapshot } from '../domain/menu-import.ts';
import type { CatalogRecord } from '../domain/catalog.ts';

const pageSize = 20;
interface Props {
  draft: MenuDraft;
  setDraft: (value: MenuDraft) => void;
  catalog: CatalogRecord[];
  history: MenuSnapshot[];
  needsReview: boolean;
  create: (index: number, existing?: CatalogRecord) => void;
  publish: (snapshot: MenuSnapshot) => void;
}

export function ImportEditor({ draft, setDraft, catalog, history, needsReview, create, publish }: Props) {
  const [ocrReviewed, setOcrReviewed] = useState(false);
  const [page, setPage] = useState(0);
  const [review, setReview] = useState<number>();
  const matches = useMemo(() => draft.rows.map(rowResolver(catalog, draft.incoming)), [draft, catalog]);
  const nutritionQueue = useMemo(() => {
    const seen = new Set<string>();
    return draft.rows.flatMap(({ name }, i) => {
      const record = matches[i];
      const key = record?.id ?? name.trim().toLowerCase();
      if (!key || seen.has(key) || record?.recipe || (record && record.estimate.confidence !== 'unknown'))
        return [];
      seen.add(key);
      const result = matchNutrition(record?.name ?? name, record?.aliases);
      return result.candidates.length ? [{ i, record, name: record?.name ?? name, result }] : [];
    });
  }, [draft, matches]);
  const validation = useMemo(() => {
    try {
      return { snapshot: makeSnapshot(draft, catalog, history), error: '' };
    } catch (cause) {
      return {
        error:
          cause instanceof ZodError
            ? cause.issues
                .map((issue) => [issue.path.join(' / '), issue.message].filter(Boolean).join(' · '))
                .join('\n')
            : cause instanceof Error
              ? cause.message
              : 'Menu validation failed.',
      };
    }
  }, [draft, catalog, history]);
  const previous = history.find((item) => sameLocation(item.menu, draft))?.menu;
  const snapshot = validation.snapshot;
  const changes = snapshot && compareMenus(previous, snapshot.menu);
  const unresolved = draft.rows.filter(
    (row, index) => (row.name || row.meal || row.category) && !matches[index],
  ).length;
  function jumpToIssue() {
    const index = draft.rows.findIndex((row, i) => !matches[i] && !!(row.name || row.meal || row.category));
    if (index < 0) return;
    setPage(Math.floor(index / pageSize));
    requestAnimationFrame(() => document.getElementById('assignment-' + index)?.focus());
  }
  function update(index: number, patch: Partial<ImportRow>) {
    setDraft({ ...draft, rows: draft.rows.map((row, i) => (i === index ? { ...row, ...patch } : row)) });
  }

  return (
    <>
      <section className="phase-card">
        <div className="admin-heading">
          <h2>Location and effective dates</h2>
          {unresolved > 0 && (
            <button className="phase-button" onClick={jumpToIssue}>
              Review unmatched ({unresolved})
            </button>
          )}
          <a className="phase-button" href="#review-changes">
            Review changes
          </a>
        </div>
        {!!nutritionQueue.length && (
          <details>
            <summary>Optional nutrition review · {nutritionQueue.length} foods</summary>
            <p>
              Confirm the preparation before applying a source. Unresolved values stay unknown and do not
              block publication.
            </p>
            <ul className="admin-list">
              {nutritionQueue.map(({ i, name, record, result }) => (
                <li key={i}>
                  <div>
                    <strong>
                      {name} · {result.kind}
                    </strong>
                    <small>{result.candidates.map((c) => c.name).join(' / ')}</small>
                  </div>
                  <button className="phase-button" onClick={() => create(i, record)}>
                    Review source
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
        <div className="admin-grid">
          {(['campus', 'diningHall'] as const).map((key) =>
            (['id', 'name'] as const).map((field) => (
              <label key={key + field}>
                {key === 'campus' ? 'Campus ' : 'Dining hall '}
                {field === 'id' ? 'ID' : 'name'}
                <input
                  value={draft[key][field]}
                  onChange={(event) =>
                    setDraft({ ...draft, [key]: { ...draft[key], [field]: event.target.value } })
                  }
                />
              </label>
            )),
          )}
          <label>
            Effective from
            <input
              type="date"
              value={draft.validFrom}
              onChange={(event) => setDraft({ ...draft, validFrom: event.target.value })}
            />
          </label>
          <label>
            Effective through
            <input
              type="date"
              value={draft.validThrough}
              onChange={(event) => setDraft({ ...draft, validThrough: event.target.value })}
            />
          </label>
        </div>
      </section>
      <section className="phase-card">
        <div className="admin-heading">
          <h2>
            Meal times <small>IST</small>
          </h2>
          <button
            className="phase-button"
            onClick={() =>
              setDraft({
                ...draft,
                meals: [...draft.meals, { id: '', label: '', startsAt: '', endsAt: '' }],
              })
            }
          >
            Add meal
          </button>
        </div>
        {draft.meals.map((meal, index) => (
          <div className="meal-edit admin-grid" key={index}>
            {(['id', 'label', 'startsAt', 'endsAt'] as const).map((field, i) => (
              <label key={field}>
                {['Meal ID', 'Meal name', 'Start', 'End'][i]}
                <input
                  type={i > 1 ? 'time' : 'text'}
                  value={meal[field]}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDraft({
                      ...draft,
                      meals: draft.meals.map((item, j) => (j === index ? { ...item, [field]: value } : item)),
                      rows:
                        field === 'id' && meal.id
                          ? draft.rows.map((row) => (row.meal === meal.id ? { ...row, meal: value } : row))
                          : draft.rows,
                    });
                  }}
                />
              </label>
            ))}
            <button
              className="phase-button"
              aria-label={'Remove meal ' + (index + 1)}
              onClick={() => setDraft({ ...draft, meals: draft.meals.filter((_, i) => i !== index) })}
            >
              Remove meal
            </button>
          </div>
        ))}
      </section>
      <section className="phase-card">
        <div className="admin-heading">
          <div>
            <h2>Dish assignments</h2>
            <small>
              {draft.rows.length} rows · {unresolved} to review
            </small>
          </div>
          <button
            className="phase-button"
            onClick={() => {
              setPage(Math.floor(draft.rows.length / pageSize));
              setDraft({
                ...draft,
                rows: [
                  ...draft.rows,
                  { when: 'mon', meal: draft.meals[0]?.id ?? '', name: '', category: '', highlighted: false },
                ],
              });
            }}
          >
            Add row
          </button>
        </div>
        <p>A dated row replaces the weekly menu for that date. For a closed date, enter only the date.</p>
        {draft.rows.slice(page * pageSize, (page + 1) * pageSize).map((row, position) => {
          const index = page * pageSize + position;
          const matched = matches[index];
          const closed = !row.name && !row.meal && !row.category && /^\d{4}-\d{2}-\d{2}$/.test(row.when);
          return (
            <fieldset className="assignment" key={index} id={'assignment-' + index} tabIndex={-1}>
              <legend>
                Row {index + 1} · {matched?.name ?? (closed ? 'Closed date' : 'Review match')}
              </legend>
              {!closed && (
                <small>
                  Nutrition ·{' '}
                  {matched?.estimate.confidence && matched.estimate.confidence !== 'unknown'
                    ? matched.estimate.confidence
                    : matchNutrition(matched?.name ?? row.name, matched?.aliases).kind +
                      ' · review in catalog or leave unknown'}
                </small>
              )}
              <div className="admin-grid">
                <label>
                  Day or date
                  <input
                    value={row.when}
                    onChange={(event) => update(index, { when: event.target.value.toLowerCase() })}
                  />
                </label>
                <label>
                  Meal
                  <select value={row.meal} onChange={(event) => update(index, { meal: event.target.value })}>
                    <option value="">Choose meal</option>
                    {row.meal && !draft.meals.some((meal) => meal.id === row.meal) && (
                      <option value={row.meal}>{row.meal} (missing)</option>
                    )}
                    {draft.meals
                      .filter((meal) => meal.id)
                      .map((meal, i) => (
                        <option key={i} value={meal.id}>
                          {meal.label || meal.id}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Imported dish name
                  <input
                    value={row.name}
                    onChange={(event) =>
                      update(index, { name: event.target.value, catalogId: undefined, incomingId: undefined })
                    }
                  />
                </label>
                <label>
                  Category
                  <input
                    value={row.category}
                    onChange={(event) => update(index, { category: event.target.value })}
                  />
                </label>
              </div>
              <div className="admin-actions">
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={row.highlighted}
                    onChange={(event) => update(index, { highlighted: event.target.checked })}
                  />{' '}
                  Highlight
                </label>
                <button
                  className="phase-button"
                  aria-expanded={review === index}
                  onClick={() => setReview(review === index ? undefined : index)}
                >
                  Choose record
                </button>
                {!matched && !closed && (
                  <button className="phase-button" onClick={() => create(index)}>
                    Create record
                  </button>
                )}
                <button
                  className="phase-button"
                  aria-label={'Remove row ' + (index + 1)}
                  onClick={() => {
                    const rows = draft.rows.filter((_, i) => i !== index);
                    setDraft({ ...draft, rows });
                    setReview(undefined);
                    setPage(Math.min(page, Math.max(0, Math.ceil(rows.length / pageSize) - 1)));
                  }}
                >
                  Remove
                </button>
              </div>
              {review === index && (
                <label>
                  Catalog record
                  <select
                    value={row.catalogId ?? ''}
                    onChange={(event) => update(index, { catalogId: event.target.value || undefined })}
                  >
                    <option value="">Automatic exact match</option>
                    {catalog.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.diet} · {item.id}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!matched && row.incomingId && (
                <small>
                  The incoming record is new or differs from the local record. Compare preparation and
                  nutrition before choosing a match.
                </small>
              )}
            </fieldset>
          );
        })}
        {draft.rows.length > pageSize && (
          <div className="admin-actions">
            <button className="phase-button" disabled={!page} onClick={() => setPage(page - 1)}>
              Previous rows
            </button>
            <span>
              Page {page + 1} of {Math.ceil(draft.rows.length / pageSize)}
            </span>
            <button
              className="phase-button"
              disabled={(page + 1) * pageSize >= draft.rows.length}
              onClick={() => setPage(page + 1)}
            >
              Next rows
            </button>
          </div>
        )}
      </section>
      <section className="phase-card">
        <details open={!!draft.notices || !!draft.timeOverrides}>
          <summary>Closures, special menus and time changes</summary>
          <NoticeEditor draft={draft} setDraft={setDraft} />
        </details>
        <h2 id="review-changes" tabIndex={-1}>
          Review changes
        </h2>
        {snapshot && changes ? (
          <>
            <p>
              {previous
                ? 'Compared with local version ' + previous.version
                : 'First local version for this campus and hall.'}
            </p>
            <div className="change-counts">
              {(['Added', 'Removed', 'Updated'] as const).map((key) => (
                <details key={key}>
                  <summary>
                    {changes[key].length} {key.toLowerCase()}
                  </summary>
                  {changes[key].length ? (
                    <ul>
                      {changes[key].map((name, index) => (
                        <li key={index}>{name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No changes.</p>
                  )}
                </details>
              ))}
            </div>
            {previous && changes.range && (
              <p>
                {previous.validFrom} to {previous.validThrough} → {snapshot.menu.validFrom} to{' '}
                {snapshot.menu.validThrough}
              </p>
            )}
            {changes.exceptions && (
              <p>Dated notices or service hours changed. Review the dated changes above.</p>
            )}
            {previous && changes.timings && (
              <div>
                <p>
                  Previous times ·{' '}
                  {previous.meals
                    .map((meal) => meal.label + ' ' + meal.startsAt + '–' + meal.endsAt)
                    .join(', ')}
                </p>
                <p>
                  New times ·{' '}
                  {snapshot.menu.meals
                    .map((meal) => meal.label + ' ' + meal.startsAt + '–' + meal.endsAt)
                    .join(', ')}
                </p>
              </div>
            )}
            {needsReview && (
              <label>
                <input
                  type="checkbox"
                  checked={ocrReviewed}
                  onChange={(event) => setOcrReviewed(event.target.checked)}
                />{' '}
                I checked the extracted dishes, dates and times against the original.
              </label>
            )}
            <button
              className="primary"
              disabled={needsReview && !ocrReviewed}
              onClick={() => publish(snapshot)}
            >
              Accept local version {snapshot.menu.version}
            </button>
          </>
        ) : (
          <>
            <p className="admin-error" role="status">
              {validation.error}
              {unresolved > 0 && (
                <button className="phase-button" onClick={jumpToIssue}>
                  Go to first unmatched dish
                </button>
              )}
            </p>
            <button className="primary" disabled>
              Accept local version
            </button>
          </>
        )}
      </section>
    </>
  );
}
