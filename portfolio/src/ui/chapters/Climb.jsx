import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { facts } from '../../content/facts';
import { TRAIL_END, trail } from '../../engine/trail';
import { useTurn } from '../useTurn';

const read = () => trail.placed, count = facts.tech.length;

// Nel viaggio ogni tecnologia è un sasso della salita, col suo nome appoggiato sopra: toccandolo ci si arriva davanti.
function Trail({ places }) {
  const { t } = useTranslation(), box = useRef(null), names = useRef([]), [turn, reach] = useTurn(box, count, TRAIL_END), go = useRef(reach), finger = useRef(false);   // col dito o col mouse decide il clic, con la tastiera basta arrivarci
  useEffect(() => { go.current = reach; });
  useEffect(() => trail.onPick((i) => go.current(i, 'smooth')), []);
  useEffect(() => {
    const move = (marks) => marks.forEach((m, i) => {
      const b = names.current[i], a = m.alpha.toFixed(2); if (!b || (a === '0.00' && b.style.opacity === a)) return;
      b.style.opacity = a; b.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) translate(-50%, -100%)`; b.toggleAttribute('data-on', m.alpha > 0.5);
    });
    move(trail.marks ?? []); return trail.onMove(move);
  }, []);
  return (
    <div ref={box} className="gear">
      <ul>
        {facts.tech.map(({ name }, i) => (
          <li key={name}><button type="button" ref={(b) => { names.current[i] = b; }} aria-current={i === turn || undefined} onPointerDown={() => { finger.current = true; }} onFocus={() => { if (!finger.current) reach(i); }} onBlur={() => { finger.current = false; }} onClick={() => trail.pick(i)}>{name}<span className="sr">. {t('usedIn.title')}: {places[i]}</span></button></li>
        ))}
      </ul>
      <div className="steps walk" aria-hidden="true">
        {facts.tech.map(({ name }, i) => (
          <article key={name} data-turn={i === turn || undefined}>
            <p className="when">{i + 1} / {count}</p>
            <h3>{name}</h3>
            <p className="role">{t('usedIn.title')}</p>
            <p>{places[i]}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function Climb({ titleId, brief }) {
  const { t } = useTranslation(), placed = useSyncExternalStore(trail.onPlaced, read), places = facts.tech.map(({ used }) => used.map((u) => t(`usedIn.${u}`)).join(', '));
  return (
    <>
      <h2 id={titleId}>{t('stages.salita.title')}</h2>
      <p>{t('stages.salita.text')}</p>
      {placed && !brief ? <Trail places={places} /> : <dl className="tech">{facts.tech.map(({ name }, i) => <div key={name}><dt>{name}</dt><dd>{places[i]}</dd></div>)}</dl>}
    </>
  );
}
