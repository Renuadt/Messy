import { z } from 'zod';
import { parseSnapshot, type MenuSnapshot } from './menu-import.ts';

export const srmCampusId = 'srm-university-ap';
const envelope = z.strictObject({
  format: z.literal('messy-srm-release-v1'),
  publishedAt: z.iso.datetime().nullable(),
  snapshots: z.array(z.unknown()).max(120),
});

export type Publication = Omit<z.infer<typeof envelope>, 'snapshots'> & { snapshots: MenuSnapshot[] };
export const emptyPublication: Publication = {
  format: 'messy-srm-release-v1',
  publishedAt: null,
  snapshots: [],
};

export function parsePublication(value: unknown): Publication {
  const source = envelope.parse(value);
  if (source.snapshots.length && !source.publishedAt)
    throw new Error('A release with menus needs a publication timestamp.');
  const snapshots = source.snapshots.map(parseSnapshot);
  const versions = new Set<string>();
  for (const { menu } of snapshots) {
    if (menu.campus.id !== srmCampusId || menu.status !== 'published')
      throw new Error('Only accepted SRM University–AP menus can be released.');
    const id = menu.diningHall.id + '/' + menu.version;
    if (versions.has(id)) throw new Error('A dining hall release contains a duplicate version.');
    versions.add(id);
  }
  return { ...source, snapshots: snapshots.sort((a, b) => b.menu.version - a.menu.version) };
}

export function composePublication(snapshots: MenuSnapshot[], now = new Date()) {
  return parsePublication({ format: 'messy-srm-release-v1', publishedAt: now.toISOString(), snapshots });
}

export function preferPublication(previous: Publication, incoming: Publication): Publication {
  if (!incoming.publishedAt || (previous.publishedAt && incoming.publishedAt <= previous.publishedAt))
    return previous;
  return incoming;
}
