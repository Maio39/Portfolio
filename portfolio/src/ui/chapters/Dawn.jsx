import { useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { opening } from '../../engine/opening';
import { urlFor } from '../mode';

export default function Dawn({ titleId, nextId, brief, openMode }) {
  const { t } = useTranslation(), { on, done, late } = useSyncExternalStore(opening.subscribe, opening.get), start = useRef(null);
  const enter = () => { opening.end(); start.current?.focus({ preventScroll: true }); };
  return (
    <>
      <h1 id={titleId}>{t('stages.alba.title')}</h1>
      <p className="role after">{t('stages.alba.role')}</p>
      <p className="after">{t('stages.alba.text')}{!brief && ` ${t('stages.alba.journey')}`}</p>
      {!brief && (
        <>
          <span className="first-thread" aria-hidden="true" style={{ '--left': 1 - done }}><span><svg viewBox="0 0 1000 300" preserveAspectRatio="none"><path d="M-10 236C120 120 250 96 385 150S610 262 730 176 890 20 1010 -30" /></svg></span></span>
          <ul className="meanwhile">{t('stages.alba.meanwhile', { returnObjects: true }).map((line, i) => <li key={i} style={{ '--i': i }}>{line}</li>)}</ul>
          <p className="actions">
            <span className="start">
              <a ref={start} className="button primary after" href={`#${nextId}`}>{t('stages.alba.start')}</a>
              {on && late && <button type="button" className="button primary" onClick={enter}>{t('stages.alba.enter')}</button>}
              <span className="waiting"><span role="status">{on && !late ? t('stages.alba.wait') : ''}</span>{on && !late && <span className="percent" aria-hidden="true">{`${Math.round(done * 100)}%`}</span>}</span>
            </span>
            <a className="button" href={urlFor(true)} onClick={(e) => openMode(e, true)}>{t('stages.alba.short')}</a>
          </p>
        </>
      )}
    </>
  );
}
