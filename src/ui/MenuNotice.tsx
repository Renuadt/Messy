import type { Menu } from '../domain/menu.ts';

export function MenuNotice({ menu, date }: { menu: Menu; date: string }) {
  const notice = menu.notices?.[date];
  if (!notice) return null;
  return (
    <aside className="menu-notice">
      <strong>{notice.kind === 'closure' ? 'Dining hall closed' : 'Special menu'}</strong>
      <span>{notice.text}</span>
    </aside>
  );
}
