// The cup, three ways: a picture (Cut), a picture with its toppings lying in it (LayeredCup), and the big
// one whose drink is poured out and in (PouredCup). All drinks share one cup (src/lib/cup.ts), so changing
// the picture inside the same outline looks like changing the drink.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { CUP } from '../lib/cup';
import { itemImage, picture } from '../lib/images';
import { layersOf } from '../lib/layers';
import { calm } from './ui';

export function Cut({ path, sizes, className, eager = false, w = 1121, h = 1884, alt = '' }: { path: string; sizes: string; className?: string; eager?: boolean; w?: number; h?: number; alt?: string }) {
  const p = picture({ path });
  if (!p) return null;
  return (
    <picture>
      {p.avifSrcSet && <source type="image/avif" srcSet={p.avifSrcSet} sizes={sizes} />}
      <img className={className} src={p.src} srcSet={p.srcSet} sizes={p.srcSet ? sizes : undefined} alt={alt} width={w} height={h}
        loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" draggable={false} />
    </picture>
  );
}
/** Food stands on the shelf in a wide picture, drinks in the cup's. A shop's own photo keeps its own shape. */
export const isWide = (path: string | null) => !!path && /\/(popcorn-chicken|egg-waffle|mochi|sweet-potato-fries)\.png$/.test(path);
export const isOwnCup = (path: string | null) => !!path && /^photos\/.*\.png$/.test(path) && !isWide(path);

/** An item's picture. Without one: an empty cup, waiting. */
export function ItemPic({ item, sizes, eager }: { item: MenuItem; sizes: string; eager?: boolean }) {
  const path = itemImage(item);
  if (!path) return <Cut path="photos/empty.png" sizes={sizes} className="pic is-empty" eager={eager} />;
  if (isWide(path)) return <Cut path={path} sizes={sizes} className="pic is-wide" w={1440} h={960} eager={eager} />;
  return <Cut path={path} sizes={sizes} className={isOwnCup(path) ? 'pic' : 'pic is-photo'} eager={eager} />;
}

export function LayeredCup({ item, options, sizes, eager }: { item: MenuItem; options: string[]; sizes: string; eager?: boolean }) {
  const path = itemImage(item);
  const layers = isOwnCup(path) ? layersOf(path, options) : [];
  return (
    <span className="layered" aria-hidden="true">
      <ItemPic item={item} sizes={sizes} eager={eager} />
      {/* The upper layers first, so each one's wavy top lies over the foot of the one above it. */}
      {[...layers].reverse().map((l) => {
        const tall = l.bottom - l.top;
        return (
          <span key={l.key} className={`layer${l.top < 0 ? ' is-foam' : ''}`} style={{ top: `${l.top * 100}%`, height: `${tall * 100}%` }}>
            <span style={{ top: `${(-l.top / tall) * 100}%`, height: `${100 / tall}%` }}><Cut path={l.path} sizes={sizes} eager /></span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * The big cup. When the item changes, the next drink is fetched first, then rises inside the glass behind a
 * wavy edge (two layers moving against each other: transforms only). Without motion it is simply there.
 */
export function PouredCup({ item, sizes }: { item: MenuItem; sizes: string }) {
  const [glass, setGlass] = useState<{ under: MenuItem; over: MenuItem | null }>({ under: item, over: null });
  const want = useRef(item);
  const latest = glass.over ?? glass.under;
  useEffect(() => {
    want.current = item;
    if (latest.id === item.id) return;
    const show = () => { if (want.current.id === item.id) setGlass({ under: latest, over: item }); };
    const p = picture({ path: itemImage(item) ?? 'photos/empty.png' });
    if (!p) { show(); return; }
    const img = new Image();
    img.sizes = sizes; if (p.avifSrcSet ?? p.srcSet) img.srcset = (p.avifSrcSet ?? p.srcSet)!; img.src = p.src;
    img.decode().then(show, show);
  }, [item, latest, sizes]);
  const done = () => setGlass((g) => (g.over ? { under: g.over, over: null } : g));
  return (
    <>
      <ItemPic key={glass.under.id} item={glass.under} sizes={sizes} eager />
      {glass.over && (
        <span className="rise" key={glass.over.id} onAnimationEnd={(e) => { if (e.target === e.currentTarget) done(); }} ref={(el) => { if (el && calm()) done(); }}>
          <span><ItemPic item={glass.over} sizes={sizes} eager /></span>
        </span>
      )}
    </>
  );
}

export const cupBox = { '--cup-ratio': String(CUP.ratio) } as CSSProperties;
