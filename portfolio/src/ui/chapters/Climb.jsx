import { useTranslation } from 'react-i18next';
import { facts } from '../../content/facts';

export default function Climb({ titleId }) {
  const { t } = useTranslation();
  return (
    <>
      <h2 id={titleId}>{t('stages.salita.title')}</h2>
      <p>{t('stages.salita.text')}</p>
      <dl className="tech">
        {facts.tech.map(({ name, used }) => (
          <div key={name}><dt>{name}</dt><dd>{used.map((u) => t(`usedIn.${u}`)).join(', ')}</dd></div>
        ))}
      </dl>
    </>
  );
}
