// A choice from least to most (sweetness, ice, heat), drawn as a line with stops and a pearl that rolls
// along it. Underneath it is a plain group of radio buttons: arrow keys, screen readers and the engine's
// rules all work on those; the drawing only follows. Dragging the pearl picks the stop under the finger.
import { useRef, type CSSProperties, type PointerEvent } from 'react';
import type { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { money } from '../lib/format';

type Group = ReturnType<typeof useItemSelection>['groups'][number];

export function Stops({ g, currency, onPick }: { g: Group; currency: string; onPick(optionId: string): void }) {
  const rail = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const all = g.group.options; const at = all.findIndex((o) => g.selected.includes(o.id));
  const move = (e: PointerEvent) => {
    if (start.current === null || !rail.current) return;
    if (Math.abs(e.clientX - start.current) < 8 && !rail.current.hasPointerCapture(e.pointerId)) return;
    if (!rail.current.hasPointerCapture(e.pointerId)) rail.current.setPointerCapture(e.pointerId);
    const b = rail.current.getBoundingClientRect(); const i = Math.max(0, Math.min(all.length - 1, Math.floor(((e.clientX - b.left) / b.width) * all.length)));
    const o = all[i]; if (o && i !== at && o.available) onPick(o.id);
  };
  const end = () => { start.current = null; };
  const now = all[at];
  return (
    <fieldset className="stops" aria-describedby={g.problem ? g.ids.problem : g.group.description ? g.ids.rule : undefined} aria-invalid={g.problem ? true : undefined}>
      <legend id={g.ids.legend}><span className="opt-name">{g.group.name}</span></legend>
      <p className="stops-now" aria-hidden="true">{now?.name ?? 'Choose one'}</p>
      <div className="rail" ref={rail} style={{ '--n': all.length, '--at': Math.max(0, at) } as CSSProperties} onPointerDown={(e) => { start.current = e.clientX; }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <span className="rail-line" aria-hidden="true" />
        {at >= 0 && <span className="rail-thumb" aria-hidden="true"><i className="pearl" /></span>}
        {all.map((o) => (
          <label key={o.id} className="stop">
            <input type="radio" name={`g-${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => onPick(o.id)} />
            <i aria-hidden="true" /><span>{o.name}{!o.available && <small>sold out</small>}{o.available && o.priceDelta ? <small className="fig">+{money(o.priceDelta, currency)}</small> : null}</span>
          </label>
        ))}
      </div>
      {g.group.description && <p id={g.ids.rule} className="fine">{g.group.description}</p>}
      {g.problem && <p id={g.ids.problem} className="problem" tabIndex={-1}>{g.problem}</p>}
    </fieldset>
  );
}
