// The first screen: one drink, as large as the window allows, its name set on both sides of the cup, and
// loose pearls lying about. Choosing another drink pours it into the same cup; adding it drops pearls in.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { canOrder, from, pours, quick } from '../lib/drinks';
import { money } from '../lib/format';
import { GLOW } from '../lib/glow';
import { itemImage } from '../lib/images';
import { halves, wordWidth } from '../lib/lettering';
import { cart, menu } from '../lib/store';
import { Cut, ItemPic, PouredCup } from './Cup';
import { Arrow } from './icons';
import { Pearls, type Measure, type PearlsHandle } from './Pearls';
import { StatusLine } from './StatusLine';
import { useUi } from './ui';

/** Must equal the preload in index.html: the first drink is the largest picture of the page. */
export const CUP_SIZES = '(max-aspect-ratio: 1/1) min(82vw, 38vh), min(calc(59.5vh - 42px), 36vw)';

const heap: Measure = (w, h) => {
  const size = w < 600 ? 42 : Math.max(44, Math.min(68, h * 0.069));
  return { size, count: w < 600 ? 15 : w < 1000 ? 30 : Math.min(100, Math.round((w * Math.min(172, h * 0.18)) / (size * size))) };
};

/** One half of the name on one line or two, whichever lets the letters be larger. */
function lines(words: string[]): string[] {
  if (words.length < 2) return words;
  const one = wordWidth(words.join(' ')); let best = [words.join(' ')]; let width = one;
  for (let i = 1; i < words.length; i++) {
    const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')]; const w = Math.max(...two.map(wordWidth));
    if (w * 1.3 < width) { best = two; width = w * 1.3; }
  }
  return best;
}

export function Hero() {
  const c = useContent();
  const ui = useUi();
  const { menu: m, ordering } = useReadable(menu);
  const { lines: inCart } = useReadable(cart);
  const list = useMemo(() => pours(m, c.list('hero.list')), [m, c]);
  const [at, setAt] = useState(0);
  const pearls = useRef<PearlsHandle>(null);
  const cup = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [splash, setSplash] = useState(0);
  const now = list[Math.min(at, list.length - 1)];

  const go = useCallback((i: number) => { setAt(((i % list.length) + list.length) % list.length); pearls.current?.knock(210); }, [list.length]);
  // The words have another size with another drink: tell the pearls what is solid now.
  const id = now?.item.id;
  useEffect(() => { pearls.current?.refresh(); }, [id]);

  if (!now || !m) return <section className="hero is-waiting" aria-busy="true"><div className="hero-cup"><Cut path="photos/brown-sugar-milk.png" sizes={CUP_SIZES} className="pic" eager /></div></section>;

  const { item } = now;
  const [l, r] = halves(item.name);
  const left = lines(l); const right = lines(r);
  const wide = Math.max(...[...left, ...right].map(wordWidth)); const stacked = Math.max(...[l, r].map((x) => wordWidth(x.join(' '))));
  const fast = quick(item); const price = from(item); const gone = !canOrder(item);
  const already = inCart.filter((x) => x.itemId === item.id).reduce((n, x) => n + x.quantity, 0);
  const add = () => {
    if (!fast) { ui.openItem(item); return; }
    cart.add(fast.line);
    pearls.current?.pour(cup.current, () => setSplash((n) => n + 1));
    ui.say({ name: item.name });
  };
  const keys = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault(); go(at + step);
    const all = (e.currentTarget as HTMLElement).querySelectorAll('button'); (all[(at + step + list.length) % list.length] as HTMLElement | undefined)?.focus();
  };
  const down = (e: PointerEvent) => { drag.current = (e.target as HTMLElement).closest('button, a') ? null : { x: e.clientX, y: e.clientY }; };
  const up = (e: PointerEvent) => {
    const d = drag.current; drag.current = null; if (!d) return;
    const dx = e.clientX - d.x; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.4) go(at + (dx < 0 ? 1 : -1));
  };

  return (
    <section className="hero" aria-labelledby="hero-h" onPointerDown={down} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}
      style={{ '--wide': wide.toFixed(3), '--stacked': stacked.toFixed(3), '--rows-l': left.length, '--rows-r': right.length || 1 } as CSSProperties}>
      <div className="hero-light" aria-hidden="true">{list.map((p, i) => <i key={p.item.id} className={p === now ? 'is-on' : ''} style={{ '--cast': GLOW[p.glow], '--i': i } as CSSProperties} />)}</div>
      <h1 className="sr-only">{c.text('brand.name')}. {c.text('brand.place')}.</h1>
      <h2 id="hero-h" className="hero-name" key={item.id}>
        <span className="half is-left" data-solid="words">{left.map((x) => <Fragment key={x}><span>{x}</span>{' '}</Fragment>)}</span>
        <span className="half is-right" data-solid="words">{right.map((x) => <Fragment key={x}><span>{x}</span>{' '}</Fragment>)}</span>
      </h2>
      <div className={`hero-cup${splash ? ' is-splash' : ''}`} ref={cup}>
        <div className="hero-glass" key={splash}><PouredCup item={item} sizes={CUP_SIZES} /><i className="ripple" aria-hidden="true" /></div>
      </div>
      <p className="hero-line" data-solid="words">{item.description}</p>
      <div className="hero-buy">
        <button type="button" className="round is-turn" data-solid="box" aria-label="Previous drink" onClick={() => go(at - 1)}><Arrow back /></button>
        {gone ? <p className="gone" data-solid="box">Sold out for now</p> : (
          <button type="button" className="add" data-solid="box" onClick={add}>
            <span>{fast ? 'Add' : 'Choose'}{already > 0 && fast ? ' another' : ''}</span> {fast?.size && <span className="add-size">{fast.size}</span>} <span className="fig">{fast ? money(fast.price, m.currency) : `${price.more ? 'from ' : ''}${money(price.amount, m.currency)}`}</span><span className="sr-only">, {item.name}</span>
          </button>
        )}
        <button type="button" className="round is-turn" data-solid="box" aria-label="Next drink" onClick={() => go(at + 1)}><Arrow /></button>
        <button type="button" className="make" data-solid="box" onClick={() => ui.openItem(item)}>Make it yours<span className="sr-only">: {item.name}</span></button>
      </div>
      <div className="minis" role="group" aria-label="Drinks in the big cup" onKeyDown={keys}>
        {list.map((p, i) => (
          <button key={p.item.id} type="button" aria-pressed={p === now} aria-label={p.item.name} title={p.item.name} tabIndex={p === now ? 0 : -1} onClick={() => go(i)}>
            {itemImage(p.item) ? <ItemPic item={p.item} sizes="40px" /> : <span>{[...p.item.name][0]}</span>}
          </button>
        ))}
      </div>
      {ordering && <div className="hero-status"><StatusLine status={ordering} /></div>}
      <Pearls measure={heap} ref={pearls} />
    </section>
  );
}
