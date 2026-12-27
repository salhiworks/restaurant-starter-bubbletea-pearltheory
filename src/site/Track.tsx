// After the order: an empty cup that fills. Every step the shop makes pours a little more of the drink
// you ordered into it and drops a few pearls after it. The engine decides every status.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { readTrackingToken, trackingPath, type OrderStatus, type TrackedOrder } from '@profitstudio/restaurant-engine';
import { useReadable, useTracking } from '@profitstudio/restaurant-engine/react';
import { byName } from '../lib/drinks';
import { client, demo, isSimulated } from '../lib/engine';
import { money, phone, timeIn } from '../lib/format';
import { itemImage } from '../lib/images';
import { halves, wordWidth } from '../lib/lettering';
import { Link, onNavigate } from '../lib/router';
import { menu, myOrders } from '../lib/store';
import { BillLines } from './Checkout';
import { Cut, isOwnCup } from './Cup';
import { CUP_SIZES } from './Hero';
import { Pearls, type Measure, type PearlsHandle } from './Pearls';

const SAY: Record<OrderStatus, string> = {
  received: 'Got it', accepted: 'You’re next', preparing: 'Being shaken', ready: 'Come get it', out_for_delivery: 'On its way', completed: 'Drink up',
  rejected: 'Not today', cancelled: 'Called off', expired: 'No answer', no_show: 'Not collected',
};
const STATUS: Record<OrderStatus, string> = {
  received: 'Waiting for the shop to accept', accepted: 'Accepted', preparing: 'Being made', ready: 'Ready', out_for_delivery: 'Out for delivery', completed: 'Completed',
  rejected: 'Not accepted', cancelled: 'Cancelled', expired: 'Not accepted in time', no_show: 'Not picked up',
};
const REASON: Record<string, string> = {
  sold_out: 'Something you ordered sold out.', closing: 'The shop is closing.', too_busy: 'The counter is too busy right now.',
  outside_area: 'The address is outside the delivery area.', customer_request: 'Cancelled at your request.', test: 'This was a test order.', other: '',
};
/** How full the cup is at each step, as a share of its height. */
const FULL: Partial<Record<OrderStatus, number>> = { received: 0.24, accepted: 0.44, preparing: 0.7, ready: 1, out_for_delivery: 1, completed: 1 };
const BAD: OrderStatus[] = ['rejected', 'cancelled', 'expired', 'no_show'];
const STEPS: Record<'pickup' | 'delivery', OrderStatus[]> = {
  pickup: ['received', 'accepted', 'preparing', 'ready', 'completed'],
  delivery: ['received', 'accepted', 'preparing', 'out_for_delivery', 'completed'],
};
const FIRST = 'photos/pearl-milk-tea.png';

const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
/** Times read as the shop's clock, as they did at checkout; the device's until the shop is known. */
function useTz() { const { ordering, menu: m } = useReadable(menu); return ordering?.timeZone ?? m?.timeZone ?? deviceTz; }
function useToken() {
  const [token, set] = useState(() => readTrackingToken(location.hash));
  // The website's own links change the address without a hashchange: listen to both.
  useEffect(() => { const on = () => set(readTrackingToken(location.hash)); const off = onNavigate(on); window.addEventListener('hashchange', on); return () => { off(); window.removeEventListener('hashchange', on); }; }, []);
  return token;
}
/** Follows the order; in a demo, refreshes as soon as the dashboard (this tab or another) changes it. */
function useOrder(token: string | null) {
  const t = useTracking(client, token, { pollMs: isSimulated ? 4000 : 15000 });
  useEffect(() => demo?.subscribe(() => void t.tracker?.refresh()), [t.tracker]);
  return t;
}

export const OrderPlaced = () => <Following placed />;
export const Track = () => <Following />;

function Following({ placed = false }: { placed?: boolean }) {
  const token = useToken();
  const t = useOrder(token);
  const tz = useTz();
  const { menu: m } = useReadable(menu);
  const o = t.order;
  if (!token) return <NoToken />;
  const bad = !!o && BAD.includes(o.status);
  const open = !!o && !bad && o.status !== 'completed';
  if (!o) {
    return (
      <Filling word={placed ? 'Order placed' : 'Your order'} full={0} path={FIRST}>
        {t.status === 'loading' && <p role="status">Loading your order…</p>}
        {t.status === 'not_found' && <p role="alert" className="problem">We could not find this order. Check that you opened the whole link from your confirmation.</p>}
      </Filling>
    );
  }
  // The first drink of the order is the one that is poured.
  const drink = o.lines.map((l) => { const i = byName(m, l.name); return i ? itemImage(i) : null; }).find((p) => isOwnCup(p)) ?? FIRST;
  return (
    <div className="track">
      <Filling word={placed && o.status === 'received' ? 'Order placed' : o.method === 'delivery' && o.status === 'ready' ? 'Ready to go' : SAY[o.status]} full={bad ? 0 : FULL[o.status] ?? 0} path={drink}>
        <p className="track-now" role="status" aria-live="polite">
          <strong>{STATUS[o.status]}</strong>{bad && o.reason && REASON[o.reason] ? `. ${REASON[o.reason]}` : '.'}
          {open && <> {!o.asap ? 'Scheduled for' : o.method === 'pickup' ? 'Ready around' : 'With you around'} <span className="fig">{timeIn(o.estimatedReadyAt, tz, !o.asap)}</span>.</>}
          {placed && o.status === 'received' && o.acceptanceDeadline && <> {o.business.name} confirms by <span className="fig">{timeIn(o.acceptanceDeadline, tz)}</span>.</>}
        </p>
        <p className="track-code">Order <strong className="fig">{o.code}</strong></p>
      </Filling>
      <div className="track-in">
        <div>
          {!bad && <Steps o={o} tz={tz} />}
          {placed && (
            <>
              <p className="fine">Keep this page’s link to follow your order. Anyone with the link can see it.</p>
              <p className="button-row">
                <Link to={trackingPath(token, '/track')} className="add">Track this order</Link>
                {__RESTAURANT_MODE__ === 'demo' && <Link to="/admin#/orders" className="text-btn">View demo dashboard</Link>}
              </p>
            </>
          )}
          {__RESTAURANT_MODE__ !== 'production' && <p className="demo-says" role="note">Demo order: no restaurant receives this.{placed && ' It lives in this browser only.'}</p>}
          {__RESTAURANT_MODE__ === 'demo' && !placed && open && <p><Link to="/admin#/orders" className="text-btn">Move this order along in the demo dashboard</Link></p>}
          {t.error && <p className="fine" role="status">Could not refresh just now; showing the last update.</p>}
        </div>
        <Details o={o} />
      </div>
    </div>
  );
}

const lap: Measure = (w, h) => { const size = w < 600 ? 38 : Math.max(40, Math.min(62, h * 0.066)); return { size, count: w < 600 ? 18 : Math.min(64, Math.round((w * 92) / (size * size))) }; };

/** The cup of the first screen, seen from the other side of the counter: empty, and filling. */
function Filling({ word, full, path, children }: { word: string; full: number; path: string; children: ReactNode }) {
  const pearls = useRef<PearlsHandle>(null); const cup = useRef<HTMLDivElement>(null); const was = useRef(full);
  // Pearls follow the drink in: only when the shop moved the order on, not when the page opens.
  useEffect(() => { if (full > was.current) pearls.current?.pour(cup.current, () => {}, 10); was.current = full; pearls.current?.refresh(); }, [full, word]);
  const [l, r] = halves(word); const [a, b] = [l.join(' '), r.join(' ')];
  const wide = Math.max(wordWidth(a), wordWidth(b)).toFixed(3);
  return (
    <section className="hero is-filling" style={{ '--wide': wide, '--stacked': wide, '--rows-l': 1, '--rows-r': 1, '--full': full } as CSSProperties} aria-labelledby="fill-h">
      <div className="hero-light" aria-hidden="true" />
      <h1 id="fill-h" className="hero-name" key={word}><span className="half is-left" data-solid="words"><span>{a}</span> </span><span className="half is-right" data-solid="words"><span>{b}</span></span></h1>
      <div className="hero-cup" ref={cup} aria-hidden="true">
        <Cut path="photos/empty.png" sizes={CUP_SIZES} className="pic" eager />
        <span className="fill"><span><Cut path={path} sizes={CUP_SIZES} className="pic" eager /></span></span>
      </div>
      <div className="fill-words" data-solid="words">{children}</div>
      <Pearls measure={lap} ref={pearls} />
    </section>
  );
}

function Steps({ o, tz }: { o: TrackedOrder; tz: string }) {
  const at = new Map(o.timeline.map((e) => [e.status, e.at]));
  return (
    <ol className="steps">
      {STEPS[o.method].map((s) => (
        <li key={s} className={s === o.status ? 'current' : at.has(s) ? 'done' : undefined} aria-current={s === o.status ? 'step' : undefined}>
          <span>{s === 'received' ? 'Received' : STATUS[s]}</span>{at.get(s) && <span className="fig">{timeIn(at.get(s)!, tz)}</span>}
        </li>
      ))}
    </ol>
  );
}

function Details({ o }: { o: TrackedOrder }) {
  return (
    <section aria-labelledby="od" className="track-details">
      <h2 id="od" className="step">What you ordered</h2>
      <BillLines lines={o.lines.map((l) => ({ quantity: l.quantity, name: l.name, variant: l.variantName, options: l.options.map((x) => x.name), sum: money(l.lineTotal, o.currency) }))} />
      <dl className="totals"><div className="grand"><dt>Total</dt><dd className="fig">{money(o.total, o.currency)}</dd></div></dl>
      <p className="fine">{o.method === 'pickup' ? 'Pickup' : `Delivery${o.deliveryArea ? ` to ${o.deliveryArea}` : ''}`}, pay {o.payment.method === 'cash' ? 'cash' : 'by card'} in person.{o.business.phone && <> Questions? Call <a href={`tel:${o.business.phone}`}>{phone(o.business.phone)}</a>.</>}</p>
    </section>
  );
}

function NoToken() {
  const mine = myOrders();
  return (
    <div className="track">
      <Filling word="Track it" full={0.36} path={FIRST}>
        <p>Open the link from your order confirmation. The cup here fills as the shop makes your order.</p>
        {mine.length > 0 && (
          <section aria-labelledby="mine">
            <h2 id="mine" className="step">Orders from this browser</h2>
            <ul className="mine">{mine.map((o) => <li key={o.code}><Link to={trackingPath(o.token, '/track')} className="text-btn">Order&nbsp;<span className="fig">{o.code}</span></Link></li>)}</ul>
          </section>
        )}
      </Filling>
    </div>
  );
}
