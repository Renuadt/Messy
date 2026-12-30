import type { Dining, DiaryEntry, Profile, SavedPlate } from '../storage/dining.ts';
import { matchNutrition, nutrientKeys, nutritionTotals } from './nutrition.ts';
import type { Diet } from './menu.ts';
import { portionRatio } from './servings.ts';

export interface Choice {
  id: string;
  name: string;
  originalName: string;
  meal: string;
  diet: Diet;
  imageKey?: string;
  estimate: DiaryEntry['estimate'];
}
export type Picked = { dish: Choice; portions: number };
export function sourceKind(name: string, estimate: Choice['estimate']) {
  if (estimate.confidence !== 'reference estimate') return estimate.confidence;
  const match = matchNutrition(name);
  return match.estimate?.source?.url === estimate.source?.url && match.kind === 'approved equivalent'
    ? 'approved equivalent'
    : 'sourced reference';
}
const normalize = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) =>
      w
        .replace(/^(egg|nut|peanut|bean|lentil|pea|onion)s$/, '$1')
        .replace(/^(murgh|kodi)$/, 'chicken')
        .replace(/^(groundnut|groundnuts)$/, 'peanut')
        .replace(/^dahi$/, 'curd'),
    )
    .join(' ');
function contains(dish: Choice, text = '') {
  const name = ' ' + normalize(dish.name + ' ' + dish.originalName) + ' ';
  return text
    .split(/[,;\n]/)
    .map(normalize)
    .some((term) => term && name.includes(' ' + term + ' '));
}
export function conflict(dish: Choice, profile: Profile | null) {
  if (!profile) return '';
  if (contains(dish, profile.avoid)) return 'Matches your avoid list';
  if (profile.diet === 'any') return '';
  if (dish.diet === 'unknown') return 'Diet label unconfirmed';
  if (dish.diet === 'vegetarian' || (profile.diet === 'egg' && dish.diet === 'egg')) return '';
  return 'Outside your diet preference';
}
export function suggestions<T extends Choice>(
  dishes: T[],
  profile: Profile | null,
  favorites: string[],
  history: DiaryEntry[],
) {
  return dishes
    .flatMap((dish) => {
      if (conflict(dish, profile)) return [];
      const entries = history
        .filter((e) => e.dishId === dish.id)
        .sort((a, b) => a.date.localeCompare(b.date));
      const recent = entries.at(-1);
      const rating = entries.filter((e) => e.rating !== null).at(-1)?.rating;
      const saved = favorites.includes(dish.id),
        named = contains(dish, profile?.foods);
      const variety = profile?.interest === 'variety' && !recent && !!history.length;
      const familiar = profile?.interest === 'familiar' && !!recent;
      const reason = saved
        ? 'From your saved dishes.'
        : named
          ? 'Matches a food you like.'
          : rating
            ? 'You rated this ' + rating + '/5.'
            : variety
              ? 'New to your diary.'
              : recent
                ? 'Last logged ' + recent.date + '.'
                : profile && profile.diet !== 'any'
                  ? 'Matches your selected menu diet label.'
                  : 'On this menu.';
      const priority =
        Number(saved) * 8 + Number(named) * 6 + Number(variety || familiar) * 3 + (rating ? rating - 3 : 0);
      return [{ dish, reason, priority }];
    })
    .sort((a, b) => b.priority - a.priority);
}
export function startingPortion(dish: Choice, data: Dining) {
  const saved = data.servings?.find((s) => s.id === dish.id);
  const basis = dish.estimate.servingGrams;
  if (!basis || !saved) return 1;
  const n = portionRatio(saved.amount, saved.measure, basis);
  return n <= 100000 ? n : 1;
}
export function contribution(dish: Choice, state: Dining, portions: number, today: string) {
  const basis = dish.estimate.servingGrams;
  if (!basis) return 'No sourced nutrition yet';
  const profile = state.profile;
  const totals = nutritionTotals(state.entries.filter((e) => e.date === today));
  const keys = ['protein', 'kcal', 'carbs', 'fat'] as const;
  const key =
    keys.find((k) => profile?.goals[k] && dish.estimate.values[k] != null) ??
    (profile?.interest === 'fitness' && dish.estimate.values.protein !== null ? 'protein' : 'kcal');
  const value = dish.estimate.values[key];
  if (value === null) return 'Partial nutrition data';
  const goal = profile?.goals[key];
  const unit = key === 'kcal' ? ' kcal' : ' g ' + key;
  const pretty = (v: number) => Number(v.toFixed(1));
  const part = '~' + pretty(value * portions) + unit + ' at ' + pretty(portions * basis) + ' g';
  if (!goal) return part;
  return (
    part +
    ' · goal ' +
    goal +
    (key === 'kcal' ? ' kcal' : ' g') +
    (totals.known[key] < totals.count
      ? ' · partial diary'
      : totals.count
        ? ' · ~' + pretty(totals.values[key]!) + ' logged'
        : '')
  );
}
export function compare(left: Picked, right: Picked) {
  const totals = ({ dish, portions }: Picked) =>
    nutritionTotals([{ estimate: dish.estimate, portions }]).values;
  const a = totals(left),
    b = totals(right);
  return nutrientKeys.map((key) => {
    const x = a[key],
      y = b[key];
    return { key, left: x, right: y, delta: x === null || y === null ? null : y - x };
  });
}
export function snapshot(items: Picked[]) {
  return items.map(({ dish, portions }) => ({
    dishId: dish.id,
    name: dish.name,
    portions,
    basis: dish.estimate.servingGrams,
  }));
}
export function restorePlate(lines: SavedPlate['lines'], available: Choice[], profile: Profile | null) {
  const result: Record<string, number> = Object.create(null);
  if (!lines.length) return null;
  for (const line of lines) {
    const dish = available.find((d) => d.id === line.dishId);
    if (!dish || conflict(dish, profile) || Object.hasOwn(result, line.dishId)) return null;
    const basis = dish.estimate.servingGrams;
    if (!!basis !== !!line.basis) return null;
    const ratio = basis && line.basis ? (line.portions * line.basis) / basis : line.portions;
    if (!Number.isFinite(ratio) || ratio <= 0 || ratio > 100000) return null;
    result[line.dishId] = ratio;
  }
  return result;
}
export function memory(entries: DiaryEntry[]) {
  const groups = new Map<string, DiaryEntry[]>();
  const frequencies = new Map<string, { entry: DiaryEntry; times: number }>();
  for (const e of [...entries].sort((a, b) => a.date.localeCompare(b.date))) {
    const key = JSON.stringify([e.date, e.meal, e.plateId ?? e.id]);
    const group = groups.get(key) ?? [];
    group.push(e);
    groups.set(key, group);
    const portion = JSON.stringify([
      e.dishId,
      e.estimate.servingGrams ? e.estimate.servingGrams * e.portions : null,
      e.estimate.servingGrams ? null : e.portions,
    ]);
    frequencies.set(portion, { entry: e, times: (frequencies.get(portion)?.times ?? 0) + 1 });
  }
  const combos = new Map<string, { items: DiaryEntry[]; times: number }>();
  for (const items of groups.values()) {
    const signature = JSON.stringify(items.map((i) => i.dishId).sort());
    combos.set(signature, { items, times: (combos.get(signature)?.times ?? 0) + 1 });
  }
  return {
    recent: [...combos.values()].sort((a, b) => b.items[0]!.date.localeCompare(a.items[0]!.date)),
    usual: [...frequencies.values()].filter((v) => v.times > 1).sort((a, b) => b.times - a.times),
  };
}
export function commitPlate(items: Picked[], date: string, id: () => string): DiaryEntry[] {
  const plateId = id();
  return items.map(({ dish, portions }) => ({
    id: id(),
    plateId,
    dishId: dish.id,
    name: dish.name,
    date,
    meal: dish.meal,
    estimate: structuredClone(dish.estimate),
    portions,
    note: '',
    rating: null,
  }));
}
