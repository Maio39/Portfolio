import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { urlFor } from './mode';

export default function Nav({ stages, stage, brief, openMode, onLanguage }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const button = useRef(null), panel = useRef(null);
  const items = stages.filter((s) => s.menu);
  const here = stages.slice(0, stages.findIndex((s) => s.id === stage) + 1).findLast((s) => s.menu)?.id;

  useEffect(() => {
    if (!open) return undefined;
    const others = document.querySelectorAll('#contenuto, .rail');
    others.forEach((el) => el.setAttribute('inert', ''));
    document.documentElement.classList.add('menu-open');
    panel.current.querySelector('a').focus();
    const wide = window.matchMedia('(min-width: 860px)');
    const close = () => setOpen(false);
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); button.current.focus(); } };
    document.addEventListener('keydown', onKey);
    wide.addEventListener('change', close);
    return () => {
      others.forEach((el) => el.removeAttribute('inert'));
      document.documentElement.classList.remove('menu-open');
      document.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', close);
    };
  }, [open]);

  return (
    <header className={`bar${brief ? ' on-paper' : ''}${open ? ' open' : ''}`}>
      <a className="name" href="#alba" aria-label={t('nav.home')} onClick={() => setOpen(false)}>Marco Maier</a>
      <nav id="menu" ref={panel} aria-label={t('nav.label')} onClick={(e) => { if (e.target.closest('a')) setOpen(false); }}>
        {items.map((s) => <a key={s.id} href={`#${s.id}`} aria-current={here === s.id ? 'location' : undefined}>{t(`nav.${s.menu}`)}</a>)}
        <a href={urlFor(!brief)} onClick={(e) => openMode(e, !brief)}>{t(brief ? 'nav.journey' : 'nav.brief')}</a>
      </nav>
      <div className="language" role="group" aria-label={t('nav.language')}>
        {['it', 'en'].map((l) => <button key={l} type="button" lang={l} aria-pressed={i18n.resolvedLanguage === l} onClick={() => onLanguage(l)}>{l.toUpperCase()}</button>)}
      </div>
      <button ref={button} type="button" className="menu-button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{t(open ? 'nav.close' : 'nav.menu')}</button>
    </header>
  );
}
