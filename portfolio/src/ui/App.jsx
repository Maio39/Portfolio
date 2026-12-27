import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { facts } from '../content/facts';
import { visibleStages } from '../content/stages';
import { opening } from '../engine/opening';
import { currentStage, goTo, hashId } from '../engine/anchor';
import { SCENES } from '../scenes';
import Backdrop from './Backdrop';
import Brief from './Brief';
import Chapter from './Chapter';
import Nav from './Nav';
import Rail from './Rail';
import { BRIEF_IDS, isBriefUrl, urlFor } from './mode';
import { useKeepPlace } from './useKeepPlace';
import { useStage } from './useStage';
import { hasWebGL2 } from './webgl';

const all = visibleStages(facts), short = all.filter((s) => BRIEF_IDS.includes(s.id));

export default function App({ scenes = SCENES }) {
  const { t, i18n } = useTranslation();
  const has3D = Object.keys(scenes).length > 0;
  const [able] = useState(() => has3D && hasWebGL2());
  // Senza scheda grafica adatta si parte da "In breve"; il viaggio resta raggiungibile, senza 3D.
  const [brief, setBrief] = useState(() => isBriefUrl() || (has3D && !able));
  const live = able && !brief, stages = brief ? short : all;
  const stage = useStage(stages[0].id, brief);
  useKeepPlace(stages);
  const landing = useRef(true), kept = useRef(null);

  // Arrivo da link diretto, tasto Indietro o cambio di versione: si va alla tappa senza animazione.
  const land = useCallback(() => { const id = hashId(); if (id) goTo(id, { smooth: false }); else window.scrollTo({ top: 0, behavior: 'instant' }); }, []);
  // L'apertura c'è solo quando il viaggio parte dall'inizio: chi arriva a una tappa precisa la vuole vedere subito.
  useLayoutEffect(() => { if (live && [null, 'alba'].includes(hashId())) opening.begin(); return opening.end; }, [live]);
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
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('description'));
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
    if (id !== 'alba') opening.end();
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#${id}`);
    goTo(id);
    el.focus({ preventScroll: true });
  };

  const Frame = brief ? Brief : Journey;
  return (
    <div onClick={onClick}>
      <a className="skip" href="#alba">{t('nav.skip')}</a>
      <Nav stages={stages} stage={stage} brief={brief} openMode={openMode} onLanguage={onLanguage} />
      {live && <Backdrop scenes={scenes} stages={stages} />}
      <Frame live={live}>
        {stages.map((s, i) => <Chapter key={s.id} stage={s} nextId={stages[i + 1]?.id} brief={brief} openMode={openMode} />)}
      </Frame>
      {!brief && <Rail stages={stages} stage={stage} />}
    </div>
  );
}

const Journey = ({ live, children }) => <main id="contenuto" className={`journey${live ? ' live' : ''}`}>{children}</main>;
