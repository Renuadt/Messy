import { useState } from 'react';
import { Mark } from '../prototype/Art.tsx';
import '../prototype/prototype.css';
import '../prototype/personal.css';
import './admin.css';
import { UpdateNotice } from '../ui/UpdateNotice.tsx';
import { loadAdmin, saveAdmin } from '../storage/admin.ts';
import type { AdminState } from '../storage/admin.ts';
import { emptyDraft, readMenuFile, snapshotDraft } from '../domain/menu-import.ts';
import type { MenuDraft, MenuSnapshot } from '../domain/menu-import.ts';
import { catalogMatches, sameRecord } from '../domain/catalog.ts';
import type { CatalogRecord } from '../domain/catalog.ts';
import { ImportEditor } from './ImportEditor.tsx';
import { CatalogEditor, newDish } from './CatalogEditor.tsx';

function download(snapshot: MenuSnapshot) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(snapshot, null, 2) + '\n'], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = snapshot.menu.id + '-v' + snapshot.menu.version + '.json';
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
  function start(data: MenuDraft) {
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
                  <p>Choose a spreadsheet saved as CSV or a Messy JSON menu.</p>
                  <div className="admin-actions">
                    <label>
                      Menu file
                      <input
                        aria-label="Menu file"
                        type="file"
                        accept=".csv,.json"
                        onChange={async (event) => {
                          const input = event.currentTarget,
                            file = input.files?.[0];
                          if (!file) return;
                          input.value = '';
                          try {
                            if (file.size > 1_000_000) throw new Error('Choose a menu file under 1 MB.');
                            start(readMenuFile(file.name, await file.text()));
                          } catch (cause) {
                            setError(errorText(cause));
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
                    {...{ draft, setDraft, catalog: state.catalog, history: state.snapshots }}
                    create={(index) => {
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
                        <button className="phase-button" onClick={() => download(item)}>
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
