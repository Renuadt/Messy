import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/styles.css';
import { Prototype } from './prototype/Prototype.tsx';
import { loadPublicMenu } from './data/published-menu.ts';
import { loadHistoricalSample } from './data/menu-repository.ts';
import { loadAdmin } from './storage/admin.ts';
import { campusDate } from './domain/schedule.ts';
import { isEffective } from './domain/student-service.ts';

const publicSite = import.meta.env.VITE_PUBLIC_RELEASE === '1';
const rehearsal = !publicSite && import.meta.env.VITE_ARCHIVE_PREVIEW === '1';
const Admin =
  publicSite || rehearsal
    ? null
    : lazy(() => import('./admin/Admin.tsx').then((module) => ({ default: module.Admin })));
const root = createRoot(document.getElementById('root')!);
const query = new URLSearchParams(location.search);

async function bootstrap() {
  try {
    if (!rehearsal && Admin && query.has('admin')) {
      root.render(
        <StrictMode>
          <Suspense fallback={<main className="page">Opening menu management…</main>}>
            <Admin />
          </Suspense>
        </StrictMode>,
      );
    } else {
      const archive = loadHistoricalSample();
      const release = rehearsal ? { snapshots: [], publishedAt: null } : await loadPublicMenu();
      let published = release.snapshots;
      let releasedAt = release.publishedAt ?? undefined;
      try {
        const local = publicSite || rehearsal ? [] : loadAdmin().snapshots;
        if (local.length) {
          published = local;
          releasedAt = undefined;
        }
      } catch {
        /* Keep the bundled menu available if admin storage is unreadable. */
      }
      const id = (menu: typeof archive) => menu.id + '/' + menu.version;
      const menus = [...published.map((snapshot) => snapshot.menu), archive];
      const today = campusDate(new Date());
      const selectCurrent = (date: string) => menus.find((menu) => isEffective(menu, date)) ?? archive;
      const explicit = menus.find((menu) => id(menu) === query.get('menu'));
      const menu = explicit ?? selectCurrent(today);
      const allDishes = Object.assign(
        {},
        archive.dishes,
        ...published
          .slice()
          .reverse()
          .map((item) => item.menu.dishes),
        menu.dishes,
      );
      function selectMenu(value: string) {
        const url = new URL(location.href);
        url.searchParams.set('menu', value);
        url.searchParams.set('view', 'menu');
        location.assign(url);
      }
      root.render(
        <StrictMode>
          {rehearsal && (
            <aside className="archive-rehearsal">
              iPhone test preview · October 2026 archive · Historical menu
            </aside>
          )}
          <Prototype
            menu={menu}
            releasedAt={releasedAt}
            versions={menus}
            currentMenu={explicit ? undefined : selectCurrent}
            allDishes={allDishes}
            showMenuInitially={query.get('view') === 'menu'}
            choices={
              menus.length > 1
                ? {
                    current: id(menu),
                    options: menus.map((item) => ({
                      value: id(item),
                      label:
                        item.status === 'historical-sample'
                          ? 'October 2026 archive'
                          : item.campus.name +
                            ' / ' +
                            item.diningHall.name +
                            ' · ' +
                            item.validFrom +
                            ' · v' +
                            item.version,
                    })),
                    select: selectMenu,
                  }
                : undefined
            }
          />
        </StrictMode>,
      );
    }
  } catch (error) {
    console.error('Menu startup failed', error);
    root.render(
      <main className="page">
        <h1>Messy</h1>
        <p role="alert">The menu could not be loaded.</p>
      </main>,
    );
  }
}
void bootstrap();
