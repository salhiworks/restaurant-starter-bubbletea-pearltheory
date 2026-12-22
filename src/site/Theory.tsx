// What makes a good pearl. Q is what Taiwan calls food that pushes back; here the two letters of QQ are
// two round glasses with live pearls in them (src/lib/pearls.ts keeps each pearl in its own ring).
import { useContent } from '../lib/content';
import { picture } from '../lib/images';
import { Pearls, type Measure } from './Pearls';
import { MenuLink } from './ui';

const both: Measure = (w) => ({ size: w < 700 ? 30 : Math.max(34, Math.min(54, w * 0.034)), count: w < 700 ? 46 : 62 });

export function Theory() {
  const c = useContent();
  const roll = c.image('theory.rollImage'); const cook = c.image('theory.cookImage');
  const a = picture(roll); const b = picture(cook); const word = c.text('theory.word');
  return (
    <div className="theory">
      <section className="qq">
        <div className="q"><div className="q-in" data-bowl=""><h1 className="q-title" data-solid="words">{c.text('theory.title')}</h1></div></div>
        <div className="q"><div className="q-in" data-bowl=""><p className="q-text" data-solid="words">{c.text('theory.intro')}</p></div></div>
        <Pearls measure={both} />
      </section>
      <section className="part is-roll" aria-labelledby="t-roll">
        {roll && a && <picture>{a.avifSrcSet && <source type="image/avif" srcSet={a.avifSrcSet} sizes="(min-width: 800px) 46vw, 100vw" />}<img src={a.src} srcSet={a.srcSet} sizes="(min-width: 800px) 46vw, 100vw" alt={roll.alt} width={roll.w} height={roll.h} loading="lazy" /></picture>}
        <div><h2 id="t-roll" className="part-name">Rolled</h2><p>{c.text('theory.roll')}</p></div>
      </section>
      <section className="part is-cook" aria-labelledby="t-cook">
        {cook && b && <picture>{b.avifSrcSet && <source type="image/avif" srcSet={b.avifSrcSet} sizes="(min-width: 800px) 100vw, 180vw" />}<img src={b.src} srcSet={b.srcSet} sizes="(min-width: 800px) 100vw, 180vw" alt={cook.alt} width={cook.w} height={cook.h} loading="lazy" /></picture>}
        <div><h2 id="t-cook" className="part-name">Simmered</h2><p>{c.text('theory.cook')}</p></div>
      </section>
      <section className="part is-time" aria-labelledby="t-time">
        <div><h2 id="t-time" className="part-name">Thrown away</h2><p>{c.text('theory.time')}</p><p className="button-row"><MenuLink className="add">See the menu</MenuLink></p></div>
        {word && <p className="han"><span lang="zh-Hant">{word}</span>{c.text('theory.wordMeaning') && <small>{c.text('theory.wordMeaning')}</small>}</p>}
      </section>
    </div>
  );
}
