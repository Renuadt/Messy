import { useState } from 'react';
import { Mark } from '../prototype/Art.tsx';
import '../prototype/prototype.css';
import '../prototype/personal.css';
import './admin.css';
import { UpdateNotice } from '../ui/UpdateNotice.tsx';
import { loadAdmin, saveAdmin } from '../storage/admin.ts';
import type { AdminState } from '../storage/admin.ts';
import { emptyDraft, snapshotDraft } from '../domain/menu-import.ts';
import type { MenuDraft } from '../domain/menu-import.ts';
import { catalogMatches, sameRecord } from '../domain/catalog.ts';
import type { CatalogRecord } from '../domain/catalog.ts';
import { ImportEditor } from './ImportEditor.tsx';
import { CatalogEditor, newDish } from './CatalogEditor.tsx';

import { readSource } from './import-source.ts';
import { composePublication } from '../domain/publication.ts';
import { estimateFor } from '../domain/nutrition.ts';

function download(snapshot: unknown, filename: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(snapshot, null, 2) + '\n'], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function errorText(cause: unknown) {
  return cause instanceof Error ? cause.message : 'Unable to complete this action.';
}

export function Admin() {
  const [state, setState] = useState<AdminState | null>(() => {
    try {
      return loadAdmin();
    } catch {
      return null;
    }
  });
  const [tab, setTab] = useState<'import' | 'catalog' | 'history'>('import');
  const [draft, setDraft] = useState<MenuDraft | null>(null);
  const [draftKey, setDraftKey] = useState(0);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<{ record: CatalogRecord; editing: boolean; row?: number }>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [needsReview, setNeedsReview] = useState(false);
  const [importing, setImporting] = useState(false);
  function start(data: MenuDraft) {
    setNeedsReview(false);
    setDraft(data);
    setDraftKey((key) => key + 1);
    setTab('import');
    setEditor(undefined);
    setError('');
    setNotice('');
  }
  function review(record: CatalogRecord, row?: number) {
    setEditor({
      record: state?.catalog.some((item) => item.id === record.id) ? { ...record, id: '' } : record,
      editing: false,
      row,
    });
    setTab('catalog');
  }
  function save(record: CatalogRecord) {
    if (!state || !editor) return;
    if (!editor.editing && state.catalog.some((item) => item.id === record.id))
      throw new Error('This stable ID is already in use.');
    const conflicts = [record.name, ...record.aliases]
      .flatMap((name) => catalogMatches(state.catalog, name))
      .filter((item) => item.id !== record.id);
    if (conflicts.length)
      throw new Error(
        'Name or alias already used by ' +
          conflicts[0]!.name +
          '. Use a preparation-specific name for distinct dishes.',
      );
    const catalog = editor.editing
      ? state.catalog.map((item) => (item.id === record.id ? record : item))
      : [...state.catalog, record];
    setState(saveAdmin({ ...state, catalog }));
    if (editor.row !== undefined && draft) {
      setDraft({
        ...draft,
        rows: draft.rows.map((row, index) => (index === editor.row ? { ...row, catalogId: record.id } : row)),
      });
      setTab('import');
    }
    setEditor(undefined);
    setNotice('Catalog record saved.');
  }

  return (
    <div className="prototype phase4 admin">
      <header className="mast admin-mast">
        <a href="./" aria-label="Open student dining">
          <Mark />
        </a>
        <div className="header-tools">
          <a className="phase-button" href="./">
            Student view
          </a>
          <UpdateNotice />
        </div>
      </header>
      <main id="content">
        <header className="admin-intro">
          <p className="eyeline">Local development tools</p>
          <h1>Menu management</h1>
          <p>Review uploads, maintain the dish catalog, and accept a monthly menu for this browser.</p>
        </header>
        {!state && <p role="alert">Local admin storage could not be read. Existing data was preserved.</p>}
        {state && (
          <>
            <nav className="filter-strip admin-nav" aria-label="Administration">
              {(
                [
                  ['import', 'Import menu'],
                  ['catalog', 'Dish catalog'],
                  ['history', 'Menu history'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  aria-pressed={tab === id}
                  onClick={() => {
                    setTab(id);
                    setError('');
                    setNotice('');
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>
            {error && (
              <p role="alert" className="admin-error">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="admin-notice">
                {notice}
              </p>
            )}
            {tab === 'import' && (
              <>
                <section className="phase-card">
                  <h2>Import a menu</h2>
                  <p>
                    Upload Excel (.xlsx), CSV, Messy JSON, a photo, or OCR text. Review extracted text against
                    the original.
                  </p>
                  {importing && <p role="status">Reading menu file…</p>}
                  <div className="admin-actions">
                    <label>
                      Menu file
                      <input
                        aria-label="Menu file"
                        type="file"
                        accept=".csv,.json,.xlsx,.txt,image/jpeg,image/png,image/webp"
                        disabled={importing}
                        onChange={async (event) => {
                          const input = event.currentTarget,
                            file = input.files?.[0];
                          if (!file) return;
                          input.value = '';
                          try {
                            setImporting(true);
                            setError('');
                            const source = await readSource(file);
                            start(source.draft);
                            setNeedsReview(source.needsReview);
                            const key = 'messy.menu-upload-checksums.v1';
                            const history = (localStorage.getItem(key) ?? '').split(',').filter(Boolean);
                            if (history.includes(source.fingerprint)) {
                              setNotice('This file was already imported. Its draft is open for review.');
                            } else {
                              localStorage.setItem(
                                key,
                                [source.fingerprint, ...history].slice(0, 300).join(','),
                              );
                            }
                          } catch (cause) {
                            setError(errorText(cause));
                          } finally {
                            setImporting(false);
                          }
                        }}
                      />
                    </label>
                    <a
                      className="phase-button"
                      href={import.meta.env.BASE_URL + 'menu-template.csv'}
                      download
                    >
                      CSV template
                    </a>
                    <button className="phase-button" onClick={() => start(structuredClone(emptyDraft))}>
                      Start blank
                    </button>
                  </div>
                </section>
                {draft && (
                  <ImportEditor
                    key={draftKey}
                    needsReview={needsReview}
                    {...{ draft, setDraft, catalog: state.catalog, history: state.snapshots }}
                    create={(index, existing) => {
                      if (existing) {
                        setEditor({ record: existing, editing: true, row: index });
                        setTab('catalog');
                        return;
                      }
                      const row = draft.rows[index]!;
                      review(
                        draft.incoming.find((item) => item.id === row.incomingId) ?? newDish(row.name),
                        index,
                      );
                    }}
                    publish={(snapshot) => {
                      try {
                        setState(saveAdmin({ ...state, snapshots: [snapshot, ...state.snapshots] }));
                        setNotice(
                          'Accepted version ' +
                            snapshot.menu.version +
                            ' for ' +
                            snapshot.menu.diningHall.name +
                            '.',
                        );
                        setError('');
                        setDraft(null);
                        setTab('history');
                        window.scrollTo(0, 0);
                      } catch (cause) {
                        setError(errorText(cause));
                      }
                    }}
                  />
                )}
              </>
            )}
            {tab === 'catalog' &&
              (editor ? (
                <CatalogEditor
                  key={editor.record.id + '/' + (editor.row ?? '')}
                  initial={editor.record}
                  editing={editor.editing}
                  catalog={state.catalog}
                  save={save}
                  cancel={() => {
                    if (editor.row !== undefined) setTab('import');
                    setEditor(undefined);
                  }}
                />
              ) : (
                <section className="phase-card">
                  <div className="admin-heading">
                    <h2>Dish catalog</h2>
                    <button className="phase-button" onClick={() => review(newDish())}>
                      New dish
                    </button>
                  </div>
                  <p>{state.catalog.length} records. Catalog edits apply to future menu versions.</p>
                  <button
                    className="phase-button"
                    onClick={() => {
                      let matches = 0;
                      const catalog = state.catalog.map((item) => {
                        if (item.recipe || item.estimate.confidence !== 'unknown') return item;
                        const estimate = estimateFor(item.name, item.aliases);
                        if (estimate.confidence === 'unknown') return item;
                        matches++;
                        return { ...item, estimate };
                      });
                      try {
                        if (matches) setState(saveAdmin({ ...state, catalog }));
                        setError('');
                        setNotice(
                          matches
                            ? 'Added reference estimates to ' + matches + ' catalog records.'
                            : 'No new reference matches.',
                        );
                      } catch (cause) {
                        setError(errorText(cause));
                      }
                    }}
                  >
                    Fill exact nutrition reference matches
                  </button>
                  {draft?.incoming.some(
                    (item) => !state.catalog.some((local) => local.id === item.id && sameRecord(local, item)),
                  ) && (
                    <details>
                      <summary>Review incoming catalog records</summary>
                      <ul className="admin-list">
                        {draft.incoming
                          .filter(
                            (item) =>
                              !state.catalog.some((local) => local.id === item.id && sameRecord(local, item)),
                          )
                          .map((item) => (
                            <li key={item.id}>
                              <div>
                                <strong>{item.name}</strong>
                                <small>
                                  {item.id} · {item.estimate.confidence}
                                </small>
                              </div>
                              <button className="phase-button" onClick={() => review(item)}>
                                Review record
                              </button>
                            </li>
                          ))}
                      </ul>
                    </details>
                  )}
                  <label>
                    Find catalog records
                    <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
                  </label>
                  <ul className="admin-list">
                    {state.catalog
                      .filter((item) =>
                        [item.name, ...item.aliases, item.id]
                          .join(' ')
                          .toLowerCase()
                          .includes(search.toLowerCase()),
                      )
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((item) => (
                        <li key={item.id}>
                          <div>
                            <strong>{item.name}</strong>
                            <small>
                              {item.diet} · {item.estimate.confidence} · {item.id}
                            </small>
                          </div>
                          <button
                            className="phase-button"
                            aria-label={'Edit ' + item.name}
                            onClick={() => setEditor({ record: item, editing: true })}
                          >
                            Edit
                          </button>
                        </li>
                      ))}
                  </ul>
                </section>
              ))}
            {tab === 'history' && (
              <section className="phase-card">
                <h2>Accepted versions</h2>
                <button
                  className="phase-button"
                  disabled={!state.snapshots.length}
                  onClick={() => {
                    try {
                      download(composePublication(state.snapshots), 'srm-menu.json');
                      setError('');
                      setNotice(
                        'Release ready. Replace public/srm-menu.json in GitHub, then run Publish approved SRM menu on main.',
                      );
                    } catch (cause) {
                      setError(errorText(cause));
                    }
                  }}
                >
                  Export shared release
                </button>
                {!state.snapshots.length && (
                  <p>
                    No local menus accepted yet. The original October archive is available in the student
                    view.
                  </p>
                )}
                <ul className="admin-list">
                  {state.snapshots.map((item) => (
                    <li key={item.menu.id + '/' + item.menu.version}>
                      <div>
                        <strong>
                          {item.menu.diningHall.name} · v{item.menu.version}
                        </strong>
                        <small>
                          {item.menu.campus.name} · {item.menu.validFrom} to {item.menu.validThrough}
                        </small>
                      </div>
                      <div className="admin-actions">
                        <button className="phase-button" onClick={() => start(snapshotDraft(item))}>
                          Use as draft
                        </button>
                        <button
                          className="phase-button"
                          onClick={() => download(item, item.menu.id + '-v' + item.menu.version + '.json')}
                        >
                          Export JSON
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
