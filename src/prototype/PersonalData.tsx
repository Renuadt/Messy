import { useState } from 'react';
import { readPersonalBackup } from '../storage/backup.ts';
import type { PersonalBackup } from '../storage/backup.ts';
import { downloadFile } from '../ui/download.ts';

export function PersonalData({
  current,
  merge,
}: {
  current: PersonalBackup;
  merge: (imported: PersonalBackup) => void;
}) {
  const [pending, setPending] = useState<PersonalBackup>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  return (
    <section className="phase-card personal-backup">
      <h2>Private backup</h2>
      <p>
        Export your profile, servings, plates, private foods, saved dishes, notes and diary as a private JSON
        file.
      </p>
      <div className="today-actions">
        <button
          className="phase-button"
          onClick={() =>
            downloadFile('messy-personal-backup.json', JSON.stringify(current, null, 2), 'application/json')
          }
        >
          Export backup
        </button>
        <label className="backup-input">
          Choose backup to import{' '}
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (event) => {
              const input = event.currentTarget;
              const file = input.files?.[0];
              input.value = '';
              if (!file) return;
              setPending(undefined);
              setMessage('');
              setError('');
              try {
                if (file.size > 4_000_000) throw new Error('File too large');
                setPending(readPersonalBackup(await file.text()));
              } catch {
                setError('Choose a valid Messy personal backup under 4 MB.');
              }
            }}
          />
        </label>
      </div>
      {pending && (
        <div className="phase-card">
          <p>
            {pending.dining.entries.length} diary entries · {pending.preferences.favoriteIds.length} saved
            dishes. Existing local profile and matching entries take precedence.
          </p>
          <div className="today-actions">
            <button
              className="primary"
              onClick={() => {
                setError('');
                try {
                  merge(pending);
                  setPending(undefined);
                  setMessage('Backup merged on this device.');
                } catch {
                  setError('Could not save the backup. Check available browser storage and try again.');
                }
              }}
            >
              Merge backup
            </button>
            <button className="phase-button" onClick={() => setPending(undefined)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
