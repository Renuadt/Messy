import type { Menu } from '../domain/menu.ts';
import type { Serving } from './Measures.tsx';
import { useState } from 'react';
import { emptyProfile } from '../storage/dining.ts';
import type { Profile as ProfileData } from '../storage/dining.ts';
import { Icon } from './Art.tsx';
import { nutrientKeys } from '../domain/nutrition.ts';
import { nutrientLabels } from './Progress.tsx';

export function Profile({
  servings,
  dishes,
  forget,
  erase,
  initial,
  save,
  leave,
}: {
  initial: ProfileData | null;
  servings: Serving[];
  dishes: Menu['dishes'];
  forget: (id: string) => void;
  erase: (all: boolean) => void;
  save: (value: ProfileData) => void;
  leave: () => void;
}) {
  const [profile, setProfile] = useState(initial ?? emptyProfile);
  const [appearance, setAppearance] = useState(document.documentElement.dataset.appearance);
  return (
    <main id="content" tabIndex={-1} className="phase4 profile-page">
      <header className="phase-heading">
        <div>
          <p className="eyeline">Dining preferences</p>
          <h1>Make it yours</h1>
        </div>
        <button className="round" aria-label="Close profile" onClick={leave}>
          <Icon name="close" />
        </button>
      </header>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save({ ...profile, name: profile.name?.trim() });
        }}
      >
        <section className="phase-card settings">
          <label>
            Preferred name
            <input
              placeholder="Optional"
              autoComplete="given-name"
              maxLength={40}
              value={profile.name ?? ''}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </label>
          <h2>Appearance</h2>
          <div className="appearance" role="group" aria-label="Appearance">
            {['system', 'light', 'dark'].map((mode) => (
              <button
                type="button"
                key={mode}
                aria-pressed={mode === appearance}
                onClick={() => {
                  setAppearance(mode);
                  window.dispatchEvent(new CustomEvent('messy-theme', { detail: mode }));
                }}
              >
                {mode === 'system' ? 'Follow system' : mode === 'dark' ? 'Dark' : 'Light'}
              </button>
            ))}
          </div>
        </section>
        <section className="phase-card settings">
          <h2>Walk to mess</h2>
          <p>Optional estimates in minutes. Leave walking time blank to turn off.</p>
          <div className="walking">
            {(['walk', 'buffer'] as const).map((key) => (
              <label key={key}>
                {key === 'walk' ? 'Walking time' : 'Arrival buffer'}
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  max={key === 'walk' ? 120 : 60}
                  value={profile[key] ?? ''}
                  onChange={(event) =>
                    setProfile({
                      ...profile,
                      [key]: event.target.value === '' ? undefined : event.target.valueAsNumber,
                    })
                  }
                />
              </label>
            ))}
          </div>
        </section>
        <section className="phase-card profile-fields">
          <label>
            Dietary preference
            <select
              value={profile.diet}
              onChange={(event) =>
                setProfile({ ...profile, diet: event.target.value as ProfileData['diet'] })
              }
            >
              <option value="any">Any diet</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="egg">Vegetarian and egg</option>
            </select>
          </label>
          <label>
            Foods to avoid <small>Comma-separated. Check allergens with dining staff.</small>
            <input
              maxLength={200}
              value={profile.avoid}
              placeholder="e.g. peanuts, egg"
              onChange={(event) => setProfile({ ...profile, avoid: event.target.value })}
            />
          </label>
          <label>
            Favorite foods
            <input
              maxLength={200}
              value={profile.foods}
              placeholder="e.g. paneer, rice"
              onChange={(event) => setProfile({ ...profile, foods: event.target.value })}
            />
          </label>
          <label>
            What would you like to see?
            <select
              value={profile.interest}
              onChange={(event) =>
                setProfile({ ...profile, interest: event.target.value as ProfileData['interest'] })
              }
            >
              <option value="none">No preference</option>
              <option value="variety">More variety</option>
              <option value="familiar">Familiar dishes</option>
              <option value="fitness">Fitness and nutrition tracking</option>
            </select>
          </label>
        </section>
        <details className="phase-card profile-goals">
          <summary>Optional nutrition goals</summary>
          <p>Enter your own reference amounts. Leave any field blank.</p>
          <div className="goal-fields">
            {nutrientKeys.map((key) => (
              <label key={key}>
                {nutrientLabels[key]} ({key === 'kcal' ? 'kcal' : 'g'})
                <input
                  type="number"
                  min={0.1}
                  max={10000}
                  step="any"
                  value={profile.goals[key] ?? ''}
                  onChange={(event) =>
                    setProfile({
                      ...profile,
                      goals: {
                        ...profile.goals,
                        [key]: event.target.value ? event.target.valueAsNumber : undefined,
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
        </details>
        <div className="form-actions">
          <button className="primary">
            Save preferences <Icon name="arrow" />
          </button>
          <button type="button" onClick={leave}>
            {initial ? 'Cancel' : 'Skip for now'}
          </button>
        </div>
      </form>
      <details className="memory">
        <summary>My servings · {servings.length}</summary>
        <p>Set grams or a household measure in a dish or plate. Use &amp; save makes it your default.</p>
        {servings.map((s) => (
          <div className="heading" key={s.id}>
            <span>
              {dishes[s.id]?.name ?? s.id} · {s.amount} {s.measure.unit} (
              {Number((s.amount * s.measure.grams).toFixed(2))} g)
            </span>
            <button className="phase-button" onClick={() => forget(s.id)}>
              Reset
            </button>
          </div>
        ))}
      </details>
      <details className="memory">
        <summary>Manage local data</summary>
        <p>Export a backup below before deleting. Appearance and local menu versions are kept.</p>
        <button
          className="phase-button"
          onClick={() =>
            confirm('Delete your profile, goals and walking preferences? Keep your diary and saved foods.') &&
            erase(false)
          }
        >
          Delete profile
        </button>
        <button
          className="delete-plan"
          onClick={() =>
            confirm(
              'Permanently erase this profile, diary, favorites, notes, personal foods, portions and plates on this device?',
            ) && erase(true)
          }
        >
          Delete all dining data
        </button>
      </details>
    </main>
  );
}
