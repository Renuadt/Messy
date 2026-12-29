import { emptyDraft, dateFormat } from './menu-import.ts';
import type { MenuDraft } from './menu-import.ts';

const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const mealNames: Record<string, string> = {
  breakfast: 'breakfast',
  lunch: 'lunch',
  snack: 'snack',
  snacks: 'snack',
  dinner: 'dinner',
};

export function draftFromOcr(text: string): MenuDraft {
  if (text.length > 100_000) throw new Error('OCR text is too long. Split the menu into smaller pages.');
  const result = structuredClone(emptyDraft);
  let when = '';
  let meal = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const heading = line.replace(/:$/, '').toLowerCase();
    const weekday = dayNames.find((name) => name === heading || name.slice(0, 3) === heading);
    if (weekday || dateFormat.safeParse(heading).success) {
      when = weekday?.slice(0, 3) ?? heading;
      meal = '';
      continue;
    }
    const service =
      /^(breakfast|lunch|snacks?|dinner)\b\s*(?:[:–-]\s*)?(?:(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2}))?$/i.exec(
        line,
      );
    if (service) {
      const label = service[1]!.toLowerCase();
      meal = mealNames[label]!;
      if (!result.meals.some((item) => item.id === meal)) {
        result.meals.push({
          id: meal,
          label: label.charAt(0).toUpperCase() + label.slice(1),
          startsAt: service[2] ?? '',
          endsAt: service[3] ?? '',
        });
      }
      continue;
    }
    result.rows.push({
      when,
      meal,
      name: line.replace(/^[-•]\s*/, ''),
      category: 'Menu',
      highlighted: false,
    });
    if (result.rows.length > 2500) throw new Error('OCR produced too many lines.');
  }
  if (!result.rows.length) throw new Error('No dish text was detected. Try a clearer photograph.');
  return result;
}
