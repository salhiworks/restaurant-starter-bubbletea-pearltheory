// What every page can ask of the layout: the item window, the order, a short message, the bar's list of
// categories, and the way to a part of the home page (from any page).
import { createContext, useContext, type MouseEvent, type ReactNode } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { navigate } from '../lib/router';

export type Ui = {
  openItem(item: MenuItem): void;
  openOrder(): void;
  say(t: { name?: string; text?: string }): void;
  /** While the menu is on the screen the bar names the category in view and lists the others. */
  setShelf(s: { now: string; all: { id: string; name: string }[] } | null): void;
};
export const UiContext = createContext<Ui | null>(null);
export function useUi(): Ui {
  const ui = useContext(UiContext);
  if (!ui) throw new Error('useUi outside <Layout>');
  return ui;
}
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Scrolls to a section and moves keyboard focus to its heading (without a second jump). */
export function goTo(id: string, focusId = `${id}-h`) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
  document.getElementById(focusId)?.focus({ preventScroll: true });
  return true;
}
/** To the menu: a scroll on the home page, a page change (then a scroll) anywhere else. */
export function goToMenu() {
  if (location.pathname === '/' && goTo('menu')) return;
  navigate('/#menu');
}
/** A plain click only: a new tab, a new window and the like stay the browser's. */
export const plainClick = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0);

export function MenuLink({ className, children, onClick }: { className?: string; children: ReactNode; onClick?(): void }) {
  return (
    <a href="/#menu" className={className} onClick={(e) => {
      if (!plainClick(e)) return;
      e.preventDefault();
      onClick?.();
      goToMenu();
    }}>{children}</a>
  );
}
