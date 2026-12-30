import { readFileSync } from 'node:fs';
import { matchNutrition } from '../src/domain/nutrition.ts';
import { mealsOnDate, addDays } from '../src/domain/schedule.ts';
import { parseMenu } from '../src/domain/menu.ts';
const input = JSON.parse(readFileSync(process.argv[2] ?? 'src/data/october-2026.json', 'utf8'));
const menu = parseMenu(input.menu ?? input);
const counts = new Map();
for (let date = menu.validFrom; date <= menu.validThrough; date = addDays(date, 1)) {
  for (const slot of mealsOnDate(menu, date))
    for (const { dishId } of slot.entries) counts.set(dishId, (counts.get(dishId) ?? 0) + 1);
}
const rows = Object.entries(menu.dishes)
  .map(([id, dish]) => {
    const result = matchNutrition(dish.name);
    const estimate = dish.estimate ?? (menu.status === 'historical-sample' ? result.estimate : undefined);
    const kind =
      estimate?.confidence === 'recipe estimate'
        ? 'documented recipe'
        : estimate && estimate.confidence !== 'unknown'
          ? estimate.source?.url === result.estimate?.source?.url
            ? result.kind
            : estimate.confidence
          : result.kind === 'ambiguous'
            ? 'ambiguous'
            : 'unknown';
    return {
      id,
      name: dish.name,
      occurrences: counts.get(id) ?? 0,
      kind,
      source: estimate?.source?.name ?? '',
      review: result.candidates.map((c) => c.id),
    };
  })
  .sort((a, b) => b.occurrences - a.occurrences);
const totals = {};
for (const row of rows) {
  const t = (totals[row.kind] ??= { dishes: 0, occurrences: 0 });
  t.dishes++;
  t.occurrences += row.occurrences;
}
console.log(JSON.stringify({ menu: menu.id, version: menu.version, totals, rows }, null, 2));
