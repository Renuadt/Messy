import { useState } from 'react';
import { diets } from '../domain/menu.ts';
import { catalogRecordSchema, foodIdentity } from '../domain/catalog.ts';
import type { CatalogRecord } from '../domain/catalog.ts';
import { nutrientKeys, unknownNutrients } from '../domain/nutrition.ts';
import { matchNutrition, allReferences as references } from '../domain/nutrition.ts';
import type { NutritionEstimate } from '../domain/nutrition.ts';
import { calculateRecipe, recipeSchema, recipeImport } from '../domain/nutrition-record.ts';
import { dedicatedImages } from '../prototype/food-catalog.ts';

type Ingredient = {
  dishId: string;
  grams: string;
  ediblePercent?: number;
  state?: 'raw' | 'cooked' | 'as supplied';
};
const labels = { kcal: 'Energy (kcal)', protein: 'Protein (g)', carbs: 'Carbs (g)', fat: 'Fat (g)' };
export function newDish(name = ''): CatalogRecord {
  return {
    id: '',
    name,
    aliases: [],
    diet: 'unknown',
    estimate: { servingGrams: null, values: { ...unknownNutrients }, source: null, confidence: 'unknown' },
  };
}

export function CatalogEditor({
  initial,
  editing,
  catalog,
  save,
  cancel,
}: {
  initial: CatalogRecord;
  editing: boolean;
  catalog: CatalogRecord[];
  save: (record: CatalogRecord) => void;
  cancel: () => void;
}) {
  const [record, setRecord] = useState(initial);
  const [aliases, setAliases] = useState(initial.aliases.join('\n'));
  const [mode, setMode] = useState<NutritionEstimate['confidence']>(
    initial.recipe ? 'recipe estimate' : initial.estimate.confidence,
  );
  const [serving, setServing] = useState(
    String(initial.recipe?.servingGrams ?? initial.estimate.servingGrams ?? ''),
  );
  const [yieldWeight, setYield] = useState(String(initial.recipe?.cookedGrams ?? ''));
  const [items, setItems] = useState<Ingredient[]>(
    initial.recipe?.ingredients.map((item) => ({ ...item, grams: String(item.grams) })) ?? [],
  );
  const [source, setSource] = useState(initial.estimate.source ?? { name: '', url: '' });
  const [preview, setPreview] = useState<NutritionEstimate>();
  const [error, setError] = useState('');
  const ingredients = catalog.filter(
    (item) => item.id !== record.id && ['measured', 'reference estimate'].includes(item.estimate.confidence),
  );

  function calculate() {
    if (!source.name.trim() || !source.url.startsWith('https://'))
      throw new Error('Enter the recipe source name and an HTTPS URL.');
    const recipe = recipeSchema.parse({
      cookedGrams: Number(yieldWeight),
      servingGrams: Number(serving),
      ingredients: items.map((item) => ({ ...item, grams: Number(item.grams) })),
    });
    if (recipe.ingredients.some((item) => !ingredients.some((ingredient) => ingredient.id === item.dishId))) {
      throw new Error('Choose a measured or sourced ingredient for every row.');
    }
    return {
      recipe,
      estimate: calculateRecipe(recipe, (id) => ingredients.find((item) => item.id === id)?.estimate, source),
    };
  }
  const match = matchNutrition(record.name, aliases.split('\n'));
  function applyReference(id: number | string) {
    const item = references.find((r) => String(r.id) === String(id));
    if (!item) return;
    setRecord({ ...record, estimate: item.estimate });
    setMode('reference estimate');
    setServing('100');
    setSource(item.estimate.source!);
    setPreview(undefined);
  }
  function submit() {
    const estimate: NutritionEstimate = {
      servingGrams: serving ? Number(serving) : null,
      confidence: mode,
      values: mode === 'unknown' ? unknownNutrients : record.estimate.values,
      source: mode === 'unknown' ? null : source,
    };
    save(
      catalogRecordSchema.parse({
        ...record,
        id: record.id.trim() || 'dish-' + crypto.randomUUID(),
        aliases: [
          ...new Set(
            aliases
              .split('\n')
              .map((item) => item.trim())
              .filter(Boolean),
          ),
        ].filter((item) => foodIdentity(item) !== foodIdentity(record.name)),
        ...(mode === 'recipe estimate' ? calculate() : { estimate, recipe: undefined }),
      }),
    );
  }

  return (
    <section className="phase-card">
      <div className="admin-heading">
        <h2>{editing ? 'Edit catalog record' : 'New catalog record'}</h2>
        <button className="phase-button" onClick={cancel}>
          Cancel
        </button>
      </div>
      <form
        onChange={() => setPreview(undefined)}
        onSubmit={(event) => {
          event.preventDefault();
          setError('');
          try {
            submit();
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Unable to save record.');
          }
        }}
      >
        <details>
          <summary>Load an owner-reviewed SRM recipe</summary>
          <p>
            Check the dish, source, preparation and edible weights. Loading fills the form only. Calculate and
            review before saving.
          </p>
          <label>
            Recipe JSON
            <input
              type="file"
              accept=".json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  if (file.size > 64000) throw Error('Choose a recipe under 64 KB.');
                  const input = recipeImport.parse(JSON.parse(await file.text()));
                  if (input.dishId !== record.id || !editing)
                    throw Error('Open the matching saved dish before loading its recipe.');
                  if (input.recipe.ingredients.some((i) => !ingredients.some((d) => d.id === i.dishId)))
                    throw Error('Resolve missing or unsourced ingredients in the catalog first.');
                  setMode('recipe estimate');
                  setItems(input.recipe.ingredients.map((i) => ({ ...i, grams: String(i.grams) })));
                  setServing(String(input.recipe.servingGrams));
                  setYield(String(input.recipe.cookedGrams));
                  setSource(input.source);
                  setRecord({ ...record, portionNote: input.portionNote });
                  setError('');
                  setPreview(undefined);
                } catch (cause) {
                  setError(cause instanceof Error ? cause.message : 'Invalid recipe');
                }
              }}
            />
          </label>
        </details>
        <details open={mode === 'unknown' && match.candidates.length > 0}>
          <summary>Local nutrition references · {match.kind}</summary>
          <p>Review preparation and ingredients before accepting. Skip to leave nutrition unknown.</p>
          {match.candidates.map((item) => (
            <button
              key={item.id}
              type="button"
              className="phase-button"
              onClick={() => applyReference(item.id)}
            >
              Use {item.name} · {item.id}
            </button>
          ))}
          <label>
            Find a reference or recipe ingredient (per 100 g)
            <select value="" onChange={(e) => applyReference(e.target.value)}>
              <option value="">Select only a verified match</option>
              {references.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.id}
                </option>
              ))}
            </select>
          </label>
        </details>
        <div className="admin-grid">
          <label>
            Canonical name
            <input
              required
              value={record.name}
              onChange={(event) => setRecord({ ...record, name: event.target.value })}
            />
          </label>
          <label>
            Stable dish ID
            <input
              disabled={editing}
              placeholder="Generated if blank"
              value={record.id}
              onChange={(event) => setRecord({ ...record, id: event.target.value })}
            />
          </label>
          <label>
            Diet
            <select
              value={record.diet}
              onChange={(event) =>
                setRecord({ ...record, diet: event.target.value as CatalogRecord['diet'] })
              }
            >
              {diets.map((diet) => (
                <option key={diet}>{diet}</option>
              ))}
            </select>
          </label>
          <label>
            Dedicated photo
            <select
              value={record.imageKey ?? ''}
              onChange={(event) => setRecord({ ...record, imageKey: event.target.value || undefined })}
            >
              <option value="">Use existing photo rules</option>
              {dedicatedImages.map((image) => (
                <option key={image.name}>{image.name}</option>
              ))}
            </select>
          </label>
          <label>
            Alternative names<small>One per line, for the same preparation only.</small>
            <textarea value={aliases} onChange={(event) => setAliases(event.target.value)} />
          </label>
          <label>
            Portion or preparation notes
            <textarea
              maxLength={240}
              value={record.portionNote ?? ''}
              onChange={(event) => setRecord({ ...record, portionNote: event.target.value })}
            />
          </label>
        </div>
        <h3>Nutrition evidence</h3>
        <div className="admin-grid">
          <label>
            Evidence type
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as NutritionEstimate['confidence'])}
            >
              <option value="unknown">Unknown</option>
              <option value="measured">Measured</option>
              <option value="reference estimate">Sourced reference</option>
              <option value="recipe estimate">Recipe estimate</option>
            </select>
          </label>
          <label>
            Serving weight (g)
            <input
              type="number"
              min="0.01"
              step="any"
              required={mode !== 'unknown'}
              value={serving}
              onChange={(event) => setServing(event.target.value)}
            />
          </label>
          {mode !== 'unknown' && (
            <>
              <label>
                Source name
                <input
                  required
                  value={source.name}
                  onChange={(event) => setSource({ ...source, name: event.target.value })}
                />
              </label>
              <label>
                Source HTTPS URL
                <input
                  type="url"
                  required
                  value={source.url}
                  onChange={(event) => setSource({ ...source, url: event.target.value })}
                />
              </label>
            </>
          )}
          {mode !== 'unknown' &&
            mode !== 'recipe estimate' &&
            nutrientKeys.map((key) => (
              <label key={key}>
                {labels[key]} per serving
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="Unknown"
                  value={record.estimate.values[key] ?? ''}
                  onChange={(event) =>
                    setRecord({
                      ...record,
                      estimate: {
                        ...record.estimate,
                        values: {
                          ...record.estimate.values,
                          [key]: event.target.value === '' ? null : event.target.valueAsNumber,
                        },
                      },
                    })
                  }
                />
              </label>
            ))}
        </div>
        {mode === 'recipe estimate' && (
          <div className="recipe-editor">
            <label>
              Total cooked yield (g)
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={yieldWeight}
                onChange={(event) => setYield(event.target.value)}
              />
            </label>
            <p>
              Include retained oil and water in the yield. Use edible ingredient weights in the preparation
              state described by their source. Unknown nutrients remain unknown.
            </p>
            {items.map((item, index) => (
              <div key={index} className="admin-grid">
                <label>
                  Ingredient {index + 1}
                  <select
                    required
                    value={item.dishId}
                    onChange={(event) =>
                      setItems(
                        items.map((part, i) =>
                          i === index ? { ...part, dishId: event.target.value } : part,
                        ),
                      )
                    }
                  >
                    <option value="">Choose ingredient</option>
                    {ingredients.map((part) => (
                      <option key={part.id} value={part.id}>
                        {part.name} · {part.estimate.source?.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Preparation
                  <select
                    value={item.state ?? 'as supplied'}
                    onChange={(e) =>
                      setItems(
                        items.map((part, i) =>
                          i === index ? { ...part, state: e.target.value as Ingredient['state'] } : part,
                        ),
                      )
                    }
                  >
                    {['as supplied', 'raw', 'cooked'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Edible % · use 100 for edible weight
                  <input
                    type="number"
                    required
                    min="0.01"
                    max="100"
                    step="any"
                    value={item.ediblePercent ?? 100}
                    onChange={(e) =>
                      setItems(
                        items.map((part, i) =>
                          i === index ? { ...part, ediblePercent: Number(e.target.value) } : part,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Weight including any waste (g)
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={item.grams}
                    onChange={(event) =>
                      setItems(
                        items.map((part, i) => (i === index ? { ...part, grams: event.target.value } : part)),
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className="phase-button"
                  onClick={() => {
                    setItems(items.filter((_, i) => i !== index));
                    setPreview(undefined);
                  }}
                >
                  Remove ingredient
                </button>
              </div>
            ))}
            <div className="admin-actions">
              <button
                type="button"
                className="phase-button"
                onClick={() => {
                  setItems([...items, { dishId: '', grams: '' }]);
                  setPreview(undefined);
                }}
              >
                Add ingredient
              </button>
              <button
                type="button"
                className="phase-button"
                onClick={() => {
                  setError('');
                  try {
                    setPreview(calculate().estimate);
                  } catch (cause) {
                    setPreview(undefined);
                    setError(cause instanceof Error ? cause.message : 'Unable to calculate.');
                  }
                }}
              >
                Calculate estimate
              </button>
            </div>
            {preview && (
              <p role="status">
                {nutrientKeys
                  .map((key) => labels[key] + ' ' + (preview.values[key] ?? 'unknown'))
                  .join(' · ')}{' '}
                per serving
              </p>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="admin-error">
            {error}
          </p>
        )}
        <button className="primary">Save catalog record</button>
      </form>
    </section>
  );
}
