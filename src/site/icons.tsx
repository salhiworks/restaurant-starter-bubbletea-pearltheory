// The few marks the site draws itself. All decorative: the buttons carry their own words.
import type { ReactNode } from 'react';
const Ico = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="ico">{children}</svg>;
export const Arrow = ({ back = false }: { back?: boolean }) => <Ico><path d={back ? 'M14.500 5l-7 7 7 7' : 'M9.500 5l7 7-7 7'} /></Ico>;
export const Close = () => <Ico><path d="M6 6l12 12M18 6L6 18" /></Ico>;
export const Plus = () => <Ico><path d="M12 5v14M5 12h14" /></Ico>;
export const Minus = () => <Ico><path d="M5 12h14" /></Ico>;
export const Up = () => <Ico><path d="M5 15l7-7 7 7" /></Ico>;

export function CloseButton({ onClick, label = 'Close' }: { onClick(): void; label?: string }) {
  return <button type="button" className="round close" aria-label={label} onClick={onClick}><Close /></button>;
}
/** How many: two round buttons and the number. `removes` names the line that the last "less" takes away. */
export function Stepper({ value, max = 99, label, removes, onLess, onMore }: { value: number; max?: number; label: string; removes?: string; onLess(): void; onMore(): void }) {
  const last = value <= 1;
  return (
    <div className="stepper" role="group" aria-label={removes ? `Quantity of ${removes}` : label}>
      <button type="button" className="round" aria-label={removes ? (last ? `Remove ${removes}` : `One fewer ${removes}`) : 'One fewer'} disabled={!removes && last} onClick={onLess}>{removes && last ? <Close /> : <Minus />}</button>
      <output className="fig" aria-live="polite">{value}</output>
      <button type="button" className="round" aria-label={removes ? `One more ${removes}` : 'One more'} disabled={value >= max} onClick={onMore}><Plus /></button>
    </div>
  );
}
