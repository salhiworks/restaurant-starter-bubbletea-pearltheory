// One item. On the left the cup itself: every topping lies in it as a layer, pearls fall in, a large is
// larger. On the right the choices, which are the engine's own option groups; its selection controller
// checks every rule and this only shows them.
import { useEffect, useRef, useState } from 'react';
import type { Menu as MenuData, MenuItem } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { money } from '../lib/format';
import { itemImage } from '../lib/images';
import { isPearls, layerPicture, said } from '../lib/layers';
import { cart } from '../lib/store';
import { cupBox, Cut, isWide, LayeredCup } from './Cup';
import { CloseButton, Stepper } from './icons';
import { Pearls, type Measure, type PearlsHandle } from './Pearls';
import { Stops } from './Stops';
import { calm } from './ui';

const few: Measure = (w, h) => { const size = Math.max(22, Math.min(46, h * 0.056)); return { size, count: Math.round((w / size) * 1.5) }; };
type Group = ReturnType<typeof useItemSelection>['groups'][number];
const isSlider = (g: Group) => g.control === 'radio' && site.slider.test(g.group.name) && g.group.options.length >= 3 && g.group.options.length <= 7;

export function ItemSheet({ item, menu: m, onClose }: { item: MenuItem; menu: MenuData; onClose(added: string | null): void }) {
  const sel = useItemSelection(item);
  const [tries, setTries] = useState(0);
  const added = useRef<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const cup = useRef<HTMLDivElement>(null);
  const pearls = useRef<PearlsHandle>(null);
  useEffect(() => { dialog.current?.showModal(); pearls.current?.refresh(); }, []);
  // One size is always the likely one: the first that is left is chosen, and can be changed.
  const { selection } = sel;
  useEffect(() => { const v = item.variants.find((x) => x.available); if (v) selection.chooseVariant(v.id); }, [item, selection]);
  // After a refused "Add", the first problem comes into view and takes focus.
  useEffect(() => {
    if (!tries) return;
    const el = form.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    el?.focus({ preventScroll: true });
  }, [tries]);
  const sizeMissing = tries > 0 && item.variants.length > 0 && !sel.variantId && !!sel.problem;
  const total = sel.unitEstimate !== null ? sel.unitEstimate * sel.quantity : null;
  const sizes = item.variants.length; const which = item.variants.findIndex((v) => v.id === sel.variantId);
  const grow = sizes > 1 ? 0.86 + 0.14 * ((which < 0 ? 0 : which) / (sizes - 1)) : 1;
  const inside = sel.groups.filter((g) => site.layers.test(g.group.name)).flatMap((g) => g.selected.flatMap((id) => g.group.options.find((o) => o.id === id)?.name ?? []));
  const food = isWide(itemImage(item));
  const toggle = (g: Group, id: string, name: string) => {
    const on = !g.selected.includes(id);
    selection.toggleOption(g.group.id, id);
    if (on && site.layers.test(g.group.name)) { if (isPearls(name)) pearls.current?.pour(cup.current, () => {}, 9); else pearls.current?.knock(150); }
  };
  const close = () => dialog.current?.close();
  return (
    <dialog ref={dialog} className="window item-window" aria-labelledby="item-h" onClose={() => onClose(added.current)} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <form ref={form} method="dialog" className="window-in" noValidate onSubmit={(e) => {
        e.preventDefault();
        const line = selection.confirm();
        if (!line) { setTries((k) => k + 1); return; }
        cart.add(line); added.current = item.name; close();
      }}>
        <CloseButton onClick={close} />
        <div className="window-scroll">
          <div className={`item-stage${food ? ' is-food' : ''}`} aria-hidden="true" style={cupBox}>
            <div className="item-cup" ref={cup} style={{ transform: `scale(${grow})` }}><LayeredCup item={item} options={inside} sizes={food ? '(min-width: 860px) 480px, 80vw' : '(min-width: 860px) 400px, 46vw'} eager /></div>
            {!food && <Pearls measure={few} ref={pearls} />}
          </div>
          <div className="item-choices">
            <h2 id="item-h" className="item-name">{item.name}</h2>
            {item.description && <p className="item-desc">{item.description}</p>}
            {sizes > 0 && (
              <fieldset aria-invalid={sizeMissing ? true : undefined} aria-describedby={sizeMissing ? 'size-problem' : undefined}>
                <legend><span className="opt-name">Size</span></legend>
                <div className="sizes">
                  {item.variants.map((v, i) => (
                    <label key={v.id} className="opt size">
                      <input type="radio" name="variant" checked={sel.variantId === v.id} disabled={!v.available} onChange={() => selection.chooseVariant(v.id)} />
                      {!food && <svg viewBox="0 0 30 48" aria-hidden="true" focusable="false" style={{ height: 30 + (16 * i) / Math.max(1, sizes - 1) }}><path d="M2 3h26M4 5l4 38q.5 3 3.500 3h7q3 0 3.500-3l4-38" /></svg>}
                      <span><b>{v.name}</b> <span className="fig">{v.available ? money(v.price, m.currency) : 'sold out'}</span></span>
                    </label>
                  ))}
                </div>
                {sizeMissing && <p id="size-problem" className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
              </fieldset>
            )}
            {sel.groups.map((g) => (isSlider(g) ? <Stops key={g.group.id} g={g} currency={m.currency} onPick={(id) => selection.toggleOption(g.group.id, id)} /> : (
              <fieldset key={g.group.id} aria-describedby={g.problem ? g.ids.problem : undefined} aria-invalid={g.problem ? true : undefined}>
                <legend id={g.ids.legend}><span className="opt-name">{g.group.name}</span>{g.rule && g.control !== 'radio' && <> <span id={g.ids.rule} className="opt-rule">{g.rule}</span></>}</legend>
                {g.group.description && <p className="fine">{g.group.description}</p>}
                <div className={site.layers.test(g.group.name) ? 'opts is-layers' : 'opts'}>
                  {g.group.options.map((o) => {
                    const [name, note] = said(o.name);
                    return (
                      <label key={o.id} className="opt">
                        <input type={g.control} name={`g-${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => toggle(g, o.id, o.name)} />
                        {site.layers.test(g.group.name) && <span className={`scoop${/foam/i.test(o.name) ? ' is-foam' : ''}`} aria-hidden="true"><Cut path={layerPicture(o.name)} sizes="150px" /></span>}
                        <span className="opt-words"><b>{name}</b>{note && <small> {note}</small>}</span>
                        {!o.available ? <> <span className="fig">sold out</span></> : o.priceDelta ? <> <span className="fig">+{money(o.priceDelta, m.currency)}</span></> : null}
                      </label>
                    );
                  })}
                </div>
                {g.problem && <p id={g.ids.problem} className="problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            )))}
            <Facts item={item} />
            {item.allowInstructions && (
              <div className="field">
                <label htmlFor="item-note">Note for the counter <span className="opt-rule">optional</span></label>
                <textarea id="item-note" maxLength={200} rows={2} value={sel.instructions} onChange={(e) => selection.setInstructions(e.target.value)} />
              </div>
            )}
            {tries > 0 && sel.problem && !sizeMissing && !sel.groups.some((g) => g.problem) && <p className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
          </div>
        </div>
        <div className="window-foot">
          <Stepper value={sel.quantity} label="Quantity" max={item.maxQuantity} onLess={() => selection.setQuantity(sel.quantity - 1)} onMore={() => selection.setQuantity(sel.quantity + 1)} />
          <button type="submit" className="add is-wide"><span>Add to order</span>{total !== null && <span className="fig">{money(total, m.currency)}</span>}</button>
        </div>
      </form>
    </dialog>
  );
}

function Facts({ item }: { item: MenuItem }) {
  const has = item.allergens.filter((a) => a.level !== 'may_contain').map((a) => a.label); const may = item.allergens.filter((a) => a.level === 'may_contain').map((a) => a.label);
  const list = (x: string[]) => x.join(', ').toLowerCase();
  return (
    <section className="facts" aria-label="Allergens and diet">
      {item.dietaryTags.length > 0 && <p>As it comes: {list(item.dietaryTags.map((t) => t.label))}.</p>}
      {item.allergenInfo !== 'provided' ? <p>Allergen information not provided. Ask us before you order.</p> : (
        <>
          <p><strong>Contains:</strong> {has.length ? list(has) : 'no listed allergens'}.</p>
          {may.length > 0 && <p><strong>May contain,</strong> from its options or the counter: {list(may)}.</p>}
        </>
      )}
    </section>
  );
}
