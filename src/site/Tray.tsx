// What is in the order, standing side by side: every cup with its own toppings in it.
import type { CSSProperties } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { toppings } from '../lib/chosen';
import { byId, byName } from '../lib/drinks';
import { itemImage } from '../lib/images';
import { menu } from '../lib/store';
import { cupBox, isWide, LayeredCup } from './Cup';

export type Ordered = { itemId?: string; name: string; options: string[]; quantity: number; variant?: string | null };
const MOST = 7;

export function Tray({ lines, sizes = '200px' }: { lines: Ordered[]; sizes?: string }) {
  const { menu: m } = useReadable(menu);
  const all = lines.flatMap((l) => { const item = (l.itemId && byId(m, l.itemId)) || byName(m, l.name); return item ? Array.from({ length: l.quantity }, () => ({ item, l })) : []; });
  const shown = all.slice(0, MOST); const more = all.length - shown.length;
  // Cups count for one, food for a cup and a half.
  const wide = (x: { item: MenuItem }) => (isWide(itemImage(x.item)) ? 1.6 : 1); const units = (r: { item: MenuItem }[]) => r.reduce((t, x) => t + wide(x), 0);
  const n = units(shown); const few = n > 1 ? 2.3 : 1.7; // a single one stands larger
  // Where there is height for it (the order window), more than a few stand on two shelves.
  let cut = shown.length; if (n > 2.7) { cut = 1; while (cut < shown.length - 1 && units(shown.slice(0, cut + 1)) <= n / 2 + 0.3) cut++; }
  const rows = [shown.slice(0, cut), shown.slice(cut)].filter((r) => r.length);
  return (
    <div className="tray" aria-hidden="true" style={{ ...cupBox, '--n': Math.max(few, n), '--per': Math.max(few, ...rows.map(units)), '--rows': rows.length } as CSSProperties}>
      {rows.map((r, k) => (
        <div className="tray-row" key={k}>
          {r.map(({ item, l }, i) => (
            <span key={i} className={`tray-one${isWide(itemImage(item)) ? ' is-wide' : ''}`} style={{ '--k': l.variant && item.variants.length > 1 && item.variants[0]!.name === l.variant ? 0.9 : 1 } as CSSProperties}><LayeredCup item={item} options={toppings(item, l.options)} sizes={sizes} /></span>
          ))}
        </div>
      ))}
      {more > 0 && <b className="tray-more">+{more}</b>}
    </div>
  );
}
