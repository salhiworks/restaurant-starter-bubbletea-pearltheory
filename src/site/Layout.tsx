// The frame of every page: one bar of pearls floating at the bottom of the window (home, menu, visit, the
// order), the item window, the order window and the footer. There is nothing at the top of any page.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MODE_NOTICES, type MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { demo, isSimulated } from '../lib/engine';
import { money, phone } from '../lib/format';
import { isBundledPicture, itemImage } from '../lib/images';
import { Link, navigate, usePath } from '../lib/router';
import { cart, forgetMyOrders, menu } from '../lib/store';
import { CartPanel } from './Cart';
import { Up } from './icons';
import { ItemSheet } from './ItemSheet';
import { Pearls, type Measure } from './Pearls';
import { goTo, MenuLink, UiContext, type Ui } from './ui';

/**
 * Demo and preview only: what this website is, in the engine's words, at the foot of every page.
 * Nothing sits over the website itself (docs/DEMO-PRESENTATION.md): the checkout says it again
 * above "Place order". Callers branch on the build-time constant, so production never contains it.
 */
function DemoNotice() {
  const n = MODE_NOTICES[__RESTAURANT_MODE__ === 'demo' ? 'demo' : 'preview'];
  return <p className="foot-demo"><strong>{n.title}.</strong> {n.body}</p>;
}

/** Pages where the order is already the whole page: no order button. */
const ORDER_PAGES = ['/cart', '/checkout', '/order-placed'];
const SITE_IMAGES = ['shelves.syrup', 'theory.rollImage', 'theory.cookImage', 'visit.image'];
/** The last few pearls, at the very end of the page. */
const crumbs: Measure = (w) => ({ size: w < 600 ? 40 : 56, count: w < 600 ? 13 : Math.min(46, Math.round(w / 38)) });

export function Layout({ children }: { children: ReactNode }) {
  const { itemCount, lines } = useReadable(cart);
  const { menu: m, ordering } = useReadable(menu);
  const path = usePath().replace(/\/+$/, '') || '/';
  const c = useContent();
  const usesBundled = useMemo(() => !isSimulated && (
    SITE_IMAGES.some((id) => isBundledPicture(c.image(id)?.path))
    || (m?.categories ?? []).some((cat) => cat.items.some((i) => isBundledPicture(itemImage(i))))
  ), [c, m]);
  const name = c.text('brand.name');
  // A display estimate from the engine's own line estimates; checkout shows the engine's quote.
  const estimate = useMemo(() => lines.reduce((n, l) => n + l.display.unitEstimate * l.quantity, 0), [lines]);
  const currency = m?.currency; // the engine's, once the menu has loaded

  const [orderOpen, setOrderOpen] = useState(false);
  const [open, setOpen] = useState<MenuItem | null>(null);
  const [shelf, setShelf] = useState<Parameters<Ui['setShelf']>[0]>(null);
  const [toast, setToast] = useState<{ id: number; name?: string; text?: string } | null>(null);
  const timer = useRef(0);
  const say = useCallback((t: { name?: string; text?: string }) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), ...t });
    timer.current = window.setTimeout(() => setToast(null), 4500);
  }, []);
  const openOrder = useCallback(() => { setToast(null); setOrderOpen(true); }, []);
  const openItem = useCallback((item: MenuItem) => setOpen(item), []);
  const ui = useMemo<Ui>(() => ({ openItem, openOrder, say, setShelf }), [openItem, openOrder, say]);
  useEffect(() => { setOrderOpen(false); setOpen(null); }, [path]);

  // Demo and preview: the demo back to its fixture, in this browser only. Production folds it away.
  const resetDemo = __RESTAURANT_MODE__ !== 'production' ? () => {
    if (!demo || !confirm('Reset the demo? Orders and changes made in this browser are removed.')) return;
    demo.reset(); cart.clear(); forgetMyOrders(); void menu.load();
    navigate('/');
    document.getElementById('main')?.focus({ preventScroll: true });
    say({ text: 'The demo is reset.' });
  } : undefined;

  const ordersHere = ORDER_PAGES.includes(path);
  const items = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  const a = ordering?.business.address;
  const links = c.list('footer.links').map((x) => x.link as { href: string; label?: string } | null).filter((l): l is { href: string; label?: string } => !!l);

  return (
    <UiContext.Provider value={ui}>
      <div className={`site${ordersHere ? ' is-order' : ''}`}>
        <a className="skip" href="#main">Skip to content</a>
        <header className="bar" data-solid-fixed="">
          <nav aria-label="Main">
            <Link to="/" className="bar-home" aria-label={`${name}, home`} aria-current={path === '/' ? 'page' : undefined}><i className="pearl" aria-hidden="true" /><span>{name}</span></Link>
            {path === '/' && shelf ? <ShelfPicker key="s" {...shelf} /> : <MenuLink>Menu</MenuLink>}
            <Link to="/visit" aria-current={path === '/visit' ? 'page' : undefined}>Visit</Link>
          </nav>
          {!ordersHere && (
            <button type="button" className={`bar-order${itemCount ? ' has-items' : ''}`} onClick={openOrder} aria-haspopup="dialog">
              <span>Order</span>
              {itemCount > 0 && <><span className="sr-only">, {items}, </span>{currency && <span className="fig">{money(estimate, currency)}</span>}<span className="bar-count" key={itemCount} aria-hidden="true">{itemCount}</span></>}
            </button>
          )}
        </header>

        <main id="main" tabIndex={-1}>{children}</main>

        <footer className="foot">
          <div className="foot-in">
            <p className="foot-name" data-solid="words">{name}</p>
            <div className="foot-cols" data-solid="words">
              <div>
                {a && <address>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
                <p className="foot-links">
                  {ordering?.business.phone && <a href={`tel:${ordering.business.phone}`}>{phone(ordering.business.phone)}</a>}
                  {links.map((l, i) => <a key={i} href={l.href} rel="noopener">{l.label || l.href.replace(/^(mailto|tel):/, '')}</a>)}
                </p>
              </div>
              <nav aria-label="Footer" className="foot-links">
                <MenuLink>Menu</MenuLink><Link to="/theory">The theory</Link><Link to="/visit">Visit</Link><Link to="/track">Track an order</Link>
              </nav>
              <div className="foot-notes">
                {c.text('footer.note') && <p>{c.text('footer.note')}</p>}
                {__RESTAURANT_MODE__ !== 'production' && <DemoNotice />}
                {/* The bundled pictures are AI illustrations: the demo and preview always say so; a live site
                    only while it still shows one of them. */}
                {isSimulated
                  ? <p>The food and room images are AI illustrations made for this demo.</p>
                  : usesBundled && <p>Illustrative food pictures made with AI.</p>}
                <p className="foot-links">
                  <Link to="/admin">{__RESTAURANT_MODE__ === 'demo' ? 'Demo dashboard' : 'Restaurant dashboard'}</Link>
                  {__RESTAURANT_MODE__ !== 'production' && <button type="button" onClick={resetDemo}>{MODE_NOTICES.demo.reset}</button>}
                </p>
              </div>
            </div>
          </div>
          <Pearls measure={crumbs} />
        </footer>

        <OrderWindow open={orderOpen} onClose={() => setOrderOpen(false)} />
        {open && m && <ItemSheet item={open} menu={m} onClose={(added) => { setOpen(null); if (added) say({ name: added }); }} />}

        <div className="toast-at" role="status" aria-live="polite">
          {toast && (
            <div className="toast" key={toast.id}>
              {toast.name
                ? <><p><strong>{toast.name}</strong> is in your order.</p><button type="button" onClick={openOrder}>See order</button></>
                : <p>{toast.text}</p>}
            </div>
          )}
        </div>
      </div>
    </UiContext.Provider>
  );
}

/** In the menu, the bar says where you are and takes you to any other shelf. */
function ShelfPicker({ now, all }: { now: string; all: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const here = all.find((x) => x.id === now) ?? all[0];
  return (
    <div className="picker" ref={box} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button type="button" ref={button} aria-expanded={open} aria-controls="shelf-list" onClick={() => setOpen(!open)}><span className="sr-only">Menu, now at </span><span className="picker-now">{here?.name}</span><Up /></button>
      <ul id="shelf-list" hidden={!open}>
        {all.map((s) => <li key={s.id}><a href={`#${s.id}`} aria-current={s.id === now ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setOpen(false); goTo(s.id); }}>{s.name}</a></li>)}
      </ul>
    </div>
  );
}

function OrderWindow({ open, onClose }: { open: boolean; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="window order-window" aria-labelledby="cart-title" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      {open && <CartPanel onClose={() => ref.current?.close()} />}
    </dialog>
  );
}
