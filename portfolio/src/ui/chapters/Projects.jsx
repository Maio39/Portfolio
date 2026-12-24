import { useTranslation } from 'react-i18next';
import { facts } from '../../content/facts';

export default function Projects({ titleId }) {
  const { t } = useTranslation();
  return (
    <>
      <h2 id={titleId}>{t('stages.progetti.title')}</h2>
      <p>{t('stages.progetti.text')}</p>
      <div className="projects">
        {facts.projects.map((p) => (
          <article key={p.id} className={p.url ? 'main' : undefined}>
            <img src={import.meta.env.BASE_URL + p.image} alt={t('projects.shot', { name: p.name })} loading="lazy" width="1600" height={p.id === 'lollo' ? 544 : 816} />
            <h3>{p.name}</h3>
            <p>{t(`projects.${p.id}.text`)}</p>
            <p className="stack">{p.tech.join(', ')}</p>
            {p.url
              ? <a className="button primary" href={p.url} target="_blank" rel="noopener noreferrer">{t('projects.visit')}<span className="sr">: {p.name}, {t('projects.newTab')}</span></a>
              : <p className="closed">{t('projects.closed')}</p>}
          </article>
        ))}
      </div>
    </>
  );
}
