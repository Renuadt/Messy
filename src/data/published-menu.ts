import {
  emptyPublication,
  parsePublication,
  preferPublication,
  type Publication,
} from '../domain/publication.ts';

const cacheKey = 'messy.public-release.v1';
export async function loadPublicMenu(): Promise<Publication> {
  let previous = emptyPublication;
  try {
    const raw = localStorage.getItem(cacheKey);
    if (raw) previous = parsePublication(JSON.parse(raw));
  } catch {
    /* The bundled release can recover unavailable or corrupt storage. */
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(new URL('srm-menu.json', document.baseURI), { signal: controller.signal });
    if (!response.ok) return previous;
    const checked = preferPublication(previous, parsePublication(await response.json()));
    if (checked !== previous) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(checked));
      } catch {
        /* The offline release cache remains usable. */
      }
    }
    return checked;
  } catch {
    return previous;
  } finally {
    window.clearTimeout(timer);
  }
}
