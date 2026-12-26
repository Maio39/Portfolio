import { useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { facts } from '../../content/facts';
import { MAX_PEBBLES, cairns } from '../../engine/cairns';
import { useTurn } from '../useTurn';

const read = () => cairns.value;

// Nel viaggio ogni tappa del percorso è una pila di pietre sulla cresta: si legge quella che si ha davanti.
export default function Path({ titleId, brief }) {
  const { t } = useTranslation(), list = useRef(null), stones = useSyncExternalStore(cairns.subscribe, read);
  const steps = [...facts.jobs.map((s) => [s, 'job']), ...facts.courses.map((s) => [s, 'course'])], [turn, reach] = useTurn(list, steps.length);
  return (
    <>
      <h2 id={titleId}>{t('stages.sentiero.title')}</h2>
      <div className={brief ? 'steps' : 'steps walk'} ref={list}>
        {steps.map(([s, kind], i) => (
          <article key={s.id} data-turn={i === turn || undefined} onFocus={() => reach(i)}>
            <p className="when">{s.from} - {s.to ?? t('path.now')}<span>{t(`path.${kind}`)}</span></p>
            <h3>{s.name}</h3>
            <p className="role">{t(`path.${s.id}.role`)}</p>
            <p>{t(`path.${s.id}.text`)}</p>
            {!brief && (
              <div className="add">
                <button type="button" className="button" aria-disabled={stones[i] >= MAX_PEBBLES} onClick={() => cairns.add(i)}>{t(stones[i] >= MAX_PEBBLES ? 'path.full' : 'path.add')}<span className="sr">: {s.name}</span></button>
                <span className="sr" role="status">{stones[i] > 0 && t('path.placed', { count: stones[i] })}</span>
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
