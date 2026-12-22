// The menu as the pictures need it: finding an item by its name or id, what it costs from, which drinks
// fill the big cup (the owner's list; else the first items with a picture), and one press to order.
import type { Menu, MenuItem } from '@profitstudio/restaurant-engine';
import { createItemSelection, type CartLine } from '@profitstudio/restaurant-engine/storefront';
import { GLOW_NAMES, isGlow, type Glow } from './glow';
import { itemImage } from './images';

export const plain = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export const sameName = (a: string, b: string) => plain(a) === plain(b);

const items = (m: Menu | null | undefined) => (m?.categories ?? []).flatMap((c) => c.items);
export const byName = (m: Menu | null | undefined, name: string) => items(m).find((i) => sameName(i.name, name)) ?? null;
export const byId = (m: Menu | null | undefined, id: string) => items(m).find((i) => i.id === id) ?? null;
/** Can it be ordered at all right now? A sized item counts while one size is left. */
export const canOrder = (i: MenuItem) => i.available && (i.variants.length === 0 || i.variants.some((v) => v.available));
/** The lowest price of an item, and whether other sizes cost more. */
export function from(i: MenuItem): { amount: number; more: boolean } {
  const all = i.variants.length ? i.variants.map((v) => v.price) : [i.price ?? 0];
  const amount = Math.min(...all);
  return { amount, more: all.some((p) => p > amount) };
}

export type Quick = { line: CartLine; size: string | null; price: number };
/**
 * The item as the kitchen makes it: the first size that is left and every choice at the owner's default.
 * Null when something has no default and must be asked for; the item window then does the asking.
 * The rules stay the engine's (its selection controller builds and checks the line).
 */
export function quick(i: MenuItem): Quick | null {
  if (!canOrder(i)) return null;
  const s = createItemSelection(i);
  const size = i.variants.find((v) => v.available) ?? null;
  if (size) s.chooseVariant(size.id);
  const line = s.getSnapshot().canAdd ? s.confirm() : null;
  return line && { line, size: size?.name ?? null, price: line.display.unitEstimate };
}

export type Pour = { item: MenuItem; glow: Glow };
export function pours(m: Menu | null | undefined, list: Record<string, unknown>[]): Pour[] {
  const own = list.flatMap((l): Pour[] => {
    const item = byName(m, String(l.name ?? ''));
    return item ? [{ item, glow: isGlow(l.glow) ? l.glow : 'amber' }] : [];
  });
  if (own.length) return own;
  const pictured = items(m).filter((i) => itemImage(i));
  return (pictured.length ? pictured : items(m)).slice(0, 7).map((item, n) => ({ item, glow: GLOW_NAMES[n % GLOW_NAMES.length]! }));
}
