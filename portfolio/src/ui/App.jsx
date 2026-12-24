import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { facts } from '../content/facts';
import { visibleStages } from '../content/stages';
import { currentStage, goTo, hashId } from '../engine/anchor';
import Brief from './Brief';
import Chapter from './Chapter';
import Nav from './Nav';
import Rail from './Rail';
import { BRIEF_IDS, isBriefUrl, urlFor } from './mode';
import { useStage } from './useStage';

const all = visibleStages(facts);

export default function App() {
  const { t, i18n } = useTranslation();
  const [brief, setBrief] = useState(isBriefUrl);
  const stages = brief ? all.filter((s) => BRIEF_IDS.includes(s.id)) : all;
  const stage = useStage(stages[0].id, brief);
  const landing = useRef(true), kept = useRef(null);

  // Arrivo da link diretto, tasto Indietro o cambio di versione: si va alla tappa senza animazione.
  const land = useCallback(() => { const id = hashId(); if (id) goTo(id, { smooth: false }); else window.scrollTo({ top: 0, behavior: 'instant' }); }, []);
  useLayoutEffect(() => { if (landing.current) { landing.current = false; land(); } }, [brief, land]);
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    let moved = false; const onMove = () => { moved = true; };
    window.addEventListener('wheel', onMove, { once: true, passive: true });
    window.addEventListener('touchmove', onMove, { once: true, passive: true });
    document.fonts?.ready.then(() => { if (!moved && hashId()) land(); });
    const onPop = () => { const next = isBriefUrl(); setBrief((now) => { if (now === next) land(); else landing.current = true; return next; }); };
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('wheel', onMove); window.removeEventListener('touchmove', onMove); };
  }, [land]);

  // Cambio lingua: i testi cambiano altezza, la tappa resta ferma sotto gli occhi.
  const onLanguage = (lng) => {
    const id = currentStage(), el = document.getElementById(id);
    kept.current = el && [id, el.getBoundingClientRect().top];
    i18n.changeLanguage(lng);
  };
  useLayoutEffect(() => {
    document.title = `Marco Maier, ${t('stages.alba.role').toLowerCase()}`;
    if (!kept.current) return;
    const [id, top] = kept.current; kept.current = null;
    window.scrollTo({ top: window.scrollY + document.getElementById(id).getBoundingClientRect().top - top, behavior: 'instant' });
  }, [i18n.resolvedLanguage, t]);

  const openMode = (e, toBrief) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    window.history.pushState(null, '', urlFor(toBrief));
    landing.current = true; setBrief(toBrief);
  };
  const onClick = (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href').slice(1), el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#${id}`);
    goTo(id);
    el.focus({ preventScroll: true });
  };

  const Frame = brief ? Brief : Journey;
  return (
    <div onClick={onClick}>
      <a className="skip" href="#alba">{t('nav.skip')}</a>
      <Nav stages={stages} stage={stage} brief={brief} openMode={openMode} onLanguage={onLanguage} />
      <Frame>
        {stages.map((s, i) => <Chapter key={s.id} stage={s} nextId={stages[i + 1]?.id} brief={brief} openMode={openMode} />)}
      </Frame>
      {!brief && <Rail stages={stages} stage={stage} />}
    </div>
  );
}

const Journey = ({ children }) => <main id="contenuto" className="journey">{children}</main>;
