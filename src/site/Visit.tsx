// Where and when. The address, phone, status, weekly hours and delivery areas are the engine's
// (restaurant settings); only the words and the picture around them are content.
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { useContent } from '../lib/content';
import { phone, money } from '../lib/format';
import { picture } from '../lib/images';
import { menu } from '../lib/store';
import { Hours } from './Hours';
import { StatusLine } from './StatusLine';
import { MenuLink } from './ui';

export function Visit() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const a = s?.business.address;
  const zones = s?.methods.delivery.enabled ? s.methods.delivery.zones ?? [] : [];
  const shop = c.image('visit.image');
  const p = picture(shop);
  return (
    <div className="visit">
      <header className="visit-top">
        {shop && p && (
          <picture>
            {p.avifSrcSet && <source type="image/avif" srcSet={p.avifSrcSet} sizes="(max-aspect-ratio: 1/1) 150vh, 100vw" />}
            <img src={p.src} srcSet={p.srcSet} sizes="(max-aspect-ratio: 1/1) 150vh, 100vw" alt={shop.alt} width={shop.w} height={shop.h} fetchPriority="high" />
          </picture>
        )}
        <h1 className="visit-title">{c.text('visit.title')}</h1>
      </header>
      <div className="visit-facts">
        <section aria-label="Address">
          {a && <address>{a.line1}{a.line2 && `, ${a.line2}`}<br />{[a.locality, a.region].filter(Boolean).join(', ')} {a.postcode}</address>}
          {s?.business.phone && <p><a href={`tel:${s.business.phone}`} className="text-btn">{phone(s.business.phone)}</a></p>}
          {s && <StatusLine status={s} />}
          <div className="visit-body">
            {c.text('visit.body').split(/\n{2,}/).map((t, i) => <p key={i}>{t}</p>)}
            {c.text('visit.parking') && <p>{c.text('visit.parking')}</p>}
            <p className="button-row"><MenuLink className="add">Order for pickup</MenuLink></p>
          </div>
        </section>
        <Hours timeZone={s?.timeZone} />
      </div>
      {s && (
        <section aria-labelledby="v-areas" className="visit-areas">
          <h2 id="v-areas" className="part-name">Delivery</h2>
          {zones.length === 0 ? <p>We are not delivering right now. Pickup is on whenever we are open.</p> : (
            <div>
              <p>About {s.methods.delivery.prepMinutes} minutes to:</p>
              <ul className="areas">{zones.map((z) => <li key={z.id}><strong>{z.name}</strong> <span className="fig">{z.fee ? money(z.fee, s.currency) : 'Free'}</span>{z.minimum ? <small>Minimum order {money(z.minimum, s.currency)}</small> : null}</li>)}</ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
