// The week's opening hours, read from the restaurant's dashboard (Settings → Hours): never typed into
// the website, so the page and the ordering rules always agree. Each day is a pearl pulled long, from
// opening to closing; the line across them is the time at the shop now. It is a table underneath.
import { useEffect, useState, type CSSProperties } from 'react';
import { closureOn, isoWeekday, weekSchedule, type DayWindow } from '@profitstudio/restaurant-engine';
import { useHours } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { client, demo } from '../lib/engine';

const subscribe = demo ? (listener: () => void) => demo!.subscribe(listener) : undefined;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function clock(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  // A no-break space keeps "5:00 PM" on one line.
  return new Date(Date.UTC(2026, 0, 5, h, m)).toLocaleTimeString(site.locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
    .replace(/[ \u202f](?=[AaPp]\.?[Mm]\.?$)/, '\u00a0');
}
/** Closing at midnight is still "tonight"; any later closing time is on the next day. */
const atMidnight = (hhmm: string) => hhmm.split(':').every((n) => Number(n) === 0);
const range = (w: DayWindow) => (w.allDay ? 'Open 24 hours' : `${clock(w.opens)} – ${clock(w.closes)}${w.overnight && !atMidnight(w.closes) ? ' (next day)' : ''}`);
const date = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(site.locale, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
const share = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return ((h ?? 0) + (m ?? 0) / 60) / 24; };
/** The time of day at the shop, as a share of the day. */
function nowAt(timeZone: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return share(`${p.hour}:${p.minute}`);
}

export function Hours({ timeZone }: { timeZone: string | undefined }) {
  const h = useHours(client, { subscribe });
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 60_000); return () => window.clearInterval(id); }, []);
  if (h.status !== 'ready') return null; // no hours rather than wrong ones
  const { hours } = h;
  const today = isoWeekday(hours.today);
  const closedToday = closureOn(hours, hours.today);
  const week = weekSchedule(hours.opening);
  const now = timeZone ? nowAt(timeZone) : null;
  return (
    <section className="hours" aria-labelledby="hours">
      <h2 id="hours" className="part-name">Hours</h2>
      <table aria-labelledby="hours">
        <tbody>
          {week.map((d) => {
            const shut = d.weekday === today && closedToday;
            return (
              <tr key={d.weekday} aria-current={d.weekday === today ? 'date' : undefined}>
                <th scope="row">{DAYS[d.weekday - 1]}</th>
                <td className="fig">{shut ? 'Closed today' : d.windows.length ? d.windows.map((w, i) => <span key={i}>{range(w)}{i < d.windows.length - 1 && ','}</span>).flatMap((x, i) => (i ? [' ', x] : [x])) : 'Closed'}
                  <span className="day" aria-hidden="true">
                    {!shut && d.windows.map((w, i) => { const a = w.allDay ? 0 : share(w.opens); const b = w.allDay ? 1 : share(w.closes); return <i key={i} style={{ '--from': a, '--long': (b <= a ? 1 : b) - a } as CSSProperties} />; })}
                    {now !== null && d.weekday === today && <b style={{ '--from': now } as CSSProperties} />}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {hours.closures.length > 0 && (
        <p className="fine">Closed {hours.closures.map((c) => (c.startsOn === c.endsOn ? date(c.startsOn) : `${date(c.startsOn)} – ${date(c.endsOn)}`)).join('; ')}.</p>
      )}
    </section>
  );
}
