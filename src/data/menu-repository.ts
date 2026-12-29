import { parseMenu } from '../domain/menu.ts';
import type { Menu } from '../domain/menu.ts';
import october from './october-2026.json' with { type: 'json' };

export interface MenuQuery {
  campusId: string;
  diningHallId: string;
  date: string;
}

export interface MenuRepository {
  findPublished(query: MenuQuery): Promise<Menu | undefined>;
}

export function createSnapshotRepository(snapshots: readonly unknown[]): MenuRepository {
  const menus = snapshots.map(parseMenu);
  return {
    async findPublished({ campusId, diningHallId, date }) {
      return menus.filter((menu) =>
        menu.status === 'published' && menu.campus.id === campusId &&
        menu.diningHall.id === diningHallId && menu.validFrom <= date && date <= menu.validThrough
      ).sort((a, b) => b.version - a.version)[0];
    },
  };
}

export function loadHistoricalSample(): Menu {
  return parseMenu(october);
}
