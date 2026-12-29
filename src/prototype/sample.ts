import { estimateFor } from '../domain/nutrition.ts';
import type { NutritionEstimate } from '../domain/nutrition.ts';
import { addDays, campusDate, getMealStatus, mealsOnDate } from '../domain/schedule.ts';
import type { Diet, Menu } from '../domain/menu.ts';
import type { DiaryEntry, Profile } from '../storage/dining.ts';
import { normalizeDishName, resolveFoodImage } from './food-catalog.ts';

const display = new Map([
  ['Hyderabadi Murgh dum Biryani', ['Chicken Biryani', 'lilac']],
  ['Veg. Paneer Biryani', ['Paneer Biryani', 'lime']],
  ['Onion Utthapam', ['Onion Uttapam', 'peach']],
  ['Beetroot Poriyal', ['Beetroot Poriyal', 'pink']],
  ['Veg Raitha + Pickle', ['Vegetable Raita', 'mint']],
  ['Muffin(Eggless)', ['Eggless Muffin', 'butter']],
  ['Gobi Matar', ['Gobi Matar', 'mint']],
  ['Yellow dal', ['Yellow Dal', 'peach']],
]);

export interface Dish {
  id: string;
  name: string;
  originalName: string;
  meal: string;
  diet: Diet;
  color: string;
  estimate: NutritionEstimate;
  imageKey?: string;
}

export const dietLabels: Record<Diet, string> = {
  vegetarian: 'Vegetarian',
  egg: 'Contains egg',
  'non-vegetarian': 'Non-vegetarian',
  unknown: 'Diet unknown',
};

export function dishFor(menu: Menu, id: string, meal: string): Dish {
  const dish = menu.dishes[id]!;
  const [name = dish.name, color = 'lilac'] = display.get(dish.name) ?? [];
  return {
    id,
    name,
    originalName: dish.name,
    meal,
    diet: dish.diet,
    color,
    estimate: dish.estimate ?? estimateFor(menu.status === 'historical-sample' ? dish.name : ''),
    imageKey: dish.imageKey,
  };
}

export function diningDay(menu: Menu, now: Date) {
  const today = campusDate(now);
  const status = getMealStatus(menu, now);
  const available = today >= menu.validFrom && today <= menu.validThrough;
  const weekday = (date: string) => new Date(date + 'T00:00:00Z').getUTCDay();
  const offset = (weekday(today) - weekday(menu.validFrom) + 7) % 7;
  const sampleDate = addDays(menu.validFrom, offset);
  const date = available ? today : sampleDate <= menu.validThrough ? sampleDate : menu.validFrom;
  const slots = mealsOnDate(menu, date);
  const archive = !available || menu.status === 'historical-sample';
  return {
    today,
    date,
    slots,
    archive,
    live: archive ? undefined : status.live[0],
    next: archive ? undefined : status.upcoming,
  };
}

function terms(text: string) {
  return text.split(',').map(normalizeDishName).filter(Boolean);
}

export function suggestions(
  dishes: Dish[],
  profile: Profile | null,
  favorites: string[],
  history: DiaryEntry[],
) {
  const preferred = terms(profile?.foods ?? '');
  const avoided = terms(profile?.avoid ?? '');
  return dishes
    .flatMap((dish) => {
      const name = ' ' + normalizeDishName(dish.originalName + ' ' + dish.name) + ' ';
      const match = (term: string) => name.includes(' ' + term + ' ');
      if (avoided.some(match)) return [];
      if (profile?.diet === 'vegetarian' && dish.diet !== 'vegetarian') return [];
      if (profile?.diet === 'egg' && dish.diet !== 'vegetarian' && dish.diet !== 'egg') return [];
      const saved = favorites.includes(dish.id);
      const named = preferred.some(match);
      const tried = history.some((entry) => entry.dishId === dish.id);
      const familiar = !!profile && profile.interest === 'familiar' && tried;
      const variety = !!profile && profile.interest === 'variety' && !tried && history.length > 0;
      const tracked = profile?.interest === 'fitness' && dish.estimate.source !== null;
      const reason = saved
        ? 'From your saved dishes.'
        : named
          ? 'Matches a food you like.'
          : familiar
            ? 'You’ve logged this dish before.'
            : variety
              ? 'You haven’t logged this dish yet.'
              : tracked
                ? 'Nutrition information is available for tracking.'
                : profile && profile.diet !== 'any'
                  ? 'Matches your selected menu diet label.'
                  : 'On this menu.';
      const score =
        Number(saved) * 8 +
        Number(named) * 6 +
        Number(familiar || variety) * 3 +
        Number(tracked) * 2 +
        Number(!!resolveFoodImage(dish.imageKey ?? dish.name));
      return [{ dish, reason, score }];
    })
    .sort((a, b) => b.score - a.score);
}

export function mealName(id: string) {
  return id === 'snack' ? 'Snacks' : id.charAt(0).toUpperCase() + id.slice(1);
}

export function timeLabel(value: string) {
  const hour = Number(value.slice(0, 2));
  return (hour % 12 || 12) + value.slice(2) + (hour < 12 ? ' am' : ' pm');
}

export function dateLabel(date: string, compact = false) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: compact ? 'short' : 'long',
    day: 'numeric',
    month: 'short',
  }).format(new Date(date + 'T00:00:00Z'));
}
