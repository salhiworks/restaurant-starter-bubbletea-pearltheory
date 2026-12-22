// The menu: every category stands on the page in its own way (the owner picks which, src/lib/looks.ts).
// Pressing a drink opens it; pressing its pearl orders it as the kitchen makes it.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Menu, MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { canOrder, from, quick, sameName } from '../lib/drinks';
import { money } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { isLook, type Look } from '../lib/looks';
import { Link } from '../lib/router';
import { cart, menu } from '../lib/store';
import { cupBox, isWide, ItemPic } from './Cup';
import { Plus } from './icons';
import { goTo, useUi } from './ui';

/** How wide a picture gets in each look, for the browser to choose a file. */
const SIZES: Record<Look, [first: string, rest: string]> = {
  syrup: ['(min-width: 761px) 28vw, 44vw', '(min-width: 761px) 28vw, 44vw'],
  shelf: ['(min-width: 761px) 19vw, 38vw', '(min-width: 761px) 19vw, 38vw'],
  light: ['(min-width: 761px) 19vw, 38vw', '(min-width: 761px) 19vw, 38vw'],
  close: ['(min-width: 761px) 50vw, 108vw', '(min-width: 761px) 15vw, 36vw'],
  tops: ['(min-width: 761px) 28vw, 78vw', '(min-width: 761px) 28vw, 78vw'],
  lean: ['(min-width: 761px) 24vw, 42vw', '(min-width: 761px) 24vw, 42vw'],
  plates: ['(min-width: 761px) 54vw, 92vw', '(min-width: 761px) 54vw, 92vw'],
};
const anchor = (name: string) => `menu-${name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;

export function Shelves() {
  const c = useContent();
  const { setShelf } = useUi();
  const { menu: m, status } = useReadable(menu);
  const looks = c.list('shelves.list');
  const shelves = useMemo(() => (m?.categories ?? []).filter((x) => x.items.length).map((x) => {
    const l = looks.find((y) => sameName(String(y.category ?? ''), x.name))?.look;
    return { id: anchor(x.name), cat: x, look: isLook(l) ? l : ('shelf' as Look) };
  }), [m, looks]);
  const root = useRef<HTMLDivElement>(null);

  // The bar at the bottom says which shelf is in view.
  useEffect(() => {
    const el = root.current; if (!el || !shelves.length) return;
    const all = shelves.map((s) => ({ id: s.id, name: s.cat.name })); const seen = new Set<string>();
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) seen.add(e.target.id); else seen.delete(e.target.id);
      const now = all.find((x) => seen.has(x.id)); setShelf(now ? { now: now.id, all } : null);
    }, { rootMargin: '-55% 0px -44% 0px' });
    for (const s of shelves) { const t = document.getElementById(s.id); if (t) io.observe(t); }
    return () => { io.disconnect(); setShelf(null); };
  }, [shelves, setShelf]);

  // /#menu from another page, or a link to one shelf.
  useEffect(() => { const h = location.hash.slice(1); if (shelves.length && h.startsWith('menu')) requestAnimationFrame(() => goTo(h)); }, [shelves.length]);

  return (
    <div className="menu" id="menu" ref={root} style={cupBox}>
      <div className="news">{c.on('notice.show') && <p>{c.text('notice.text')}</p>}<Link to="/theory" className="text-btn">What makes a good pearl</Link></div>
      <h2 id="menu-h" className="sr-only" tabIndex={-1}>Menu</h2>
      {!m && <p className="shelf menu-wait" role="status">{status === 'error' ? 'The menu did not load. Check your connection and reload the page.' : 'Loading the menu…'}</p>}
      {m && shelves.map((s) => (
        <section key={s.id} id={s.id} className={`shelf is-${s.look}`} aria-labelledby={`${s.id}-h`}>
          {s.look === 'syrup' && <Back />}
          <div className="shelf-head">
            <h3 id={`${s.id}-h`} className="shelf-name" tabIndex={-1}>{s.cat.name}</h3>
            {s.cat.description && <p className="shelf-note">{s.cat.description}</p>}
          </div>
          <ul className="drinks">{s.cat.items.map((i, n) => <Drink key={i.id} item={i} m={m} look={s.look} sizes={SIZES[s.look][n ? 1 : 0]} />)}</ul>
        </section>
      ))}
    </div>
  );
}

function Back() {
  const image = useContent().image('shelves.syrup'); const p = picture(image);
  if (!image || !p) return null;
  return <div className="shelf-back"><picture>{p.avifSrcSet && <source type="image/avif" srcSet={p.avifSrcSet} sizes="(min-width: 761px) 120vw, 300vw" />}<img src={p.src} srcSet={p.srcSet} sizes="(min-width: 761px) 120vw, 300vw" alt={image.alt} width={image.w} height={image.h} loading="lazy" /></picture></div>;
}

function Drink({ item, m, look, sizes }: { item: MenuItem; m: Menu; look: Look; sizes: string }) {
  const ui = useUi();
  const [fed, setFed] = useState(0);
  const price = from(item); const open = canOrder(item); const fast = open ? quick(item) : null;
  const pic = <span key={fed} className={`drink-pic${isWide(itemImage(item)) ? ' is-wide' : ''}`} aria-hidden="true"><ItemPic item={item} sizes={sizes} /></span>;
  const add = () => { if (!fast) { ui.openItem(item); return; } cart.add(fast.line); setFed((n) => n + 1); ui.say({ name: item.name }); };
  return (
    <li className={`drink${open ? '' : ' is-gone'}${fed ? ' is-fed' : ''}`}>
      {look === 'lean' ? <span className="tilt">{pic}</span> : pic}
      <div className="drink-words">
        <h4 className="drink-name"><button type="button" onClick={() => ui.openItem(item)}>{item.name}</button></h4>
        {item.description && <p className="drink-text">{item.description}</p>}
        <p className="drink-price">{open ? <span className="fig">{price.more ? 'from ' : ''}{money(price.amount, m.currency)}</span> : 'Sold out today'}</p>
        {open && <button type="button" className="drop" aria-label={fast ? `Add ${item.name}${fast.size ? `, ${fast.size}` : ''}, ${money(fast.price, m.currency)}` : `Choose ${item.name}`} onClick={add}><Plus /></button>}
      </div>
    </li>
  );
}
