import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { facts } from '../../content/facts';
import { useNear } from '../useNear';

// Nel viaggio le schermate sono le stampe appese sul lago; in "In breve" e senza 3D sono immagini normali.
export default function Projects({ titleId }) {
  const { t } = useTranslation(), list = useRef(null), [turn, setTurn] = useState(0), [near, look] = useNear();

  // Sul telefono si legge un progetto per volta: quello della stampa che si ha davanti.
  const section = () => list.current?.closest('section');
  useEffect(() => {
    const read = () => { const r = section()?.getBoundingClientRect(); if (r?.height) setTurn((window.innerHeight / 2 - r.top) / r.height < 0.5 ? 0 : 1); };
    read(); window.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, []);
  // con la tastiera si può raggiungere il progetto che non è davanti: la pagina ci va
  const reach = (i) => {
    const s = section(); if (i === turn || !s?.closest('.live') || !window.matchMedia('(max-width: 859px)').matches) return;
    const r = s.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top + r.height * (i ? 0.7 : 0.3) - window.innerHeight / 2, behavior: 'instant' });
  };

  return (
    <>
      <h2 id={titleId}>{t('stages.progetti.title')}</h2>
      <p>{t('stages.progetti.text')}</p>
      <div className="projects" ref={list}>
        {facts.projects.map((p, i) => (
          <article key={p.id} data-turn={i === turn || undefined} onFocus={() => reach(i)}>
            <img src={import.meta.env.BASE_URL + p.image} alt={t('projects.shot', { name: p.name })} loading="lazy" width="1600" height={p.id === 'lollo' ? 1000 : 816} />
            <h3>{p.name}</h3>
            <p>{t(`projects.${p.id}.text`)}</p>
            <p className="stack">{p.tech.join(', ')}{!p.url && <> · <span className="closed">{t('projects.closed')}</span></>}</p>
            <div className="actions">
              {p.url && <a className="button primary" href={p.url} target="_blank" rel="noopener noreferrer">{t('projects.visit')}<span className="sr">: {p.name}, {t('projects.newTab')}</span></a>}
              <button type="button" className="button closer" aria-pressed={near === i} onClick={() => look(i)}>{t('projects.closer')}<span className="sr">: {p.name}</span></button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
