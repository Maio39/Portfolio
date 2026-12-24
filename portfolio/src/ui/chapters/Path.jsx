import { useTranslation } from 'react-i18next';
import { facts } from '../../content/facts';

export default function Path({ titleId }) {
  const { t } = useTranslation();
  const steps = [...facts.jobs.map((s) => [s, 'job']), ...facts.courses.map((s) => [s, 'course'])];
  return (
    <>
      <h2 id={titleId}>{t('stages.sentiero.title')}</h2>
      <div className="steps">
        {steps.map(([s, kind]) => (
          <article key={s.id}>
            <p className="when">{s.from} - {s.to ?? t('path.now')}<span>{t(`path.${kind}`)}</span></p>
            <h3>{s.name}</h3>
            <p className="role">{t(`path.${s.id}.role`)}</p>
            <p>{t(`path.${s.id}.text`)}</p>
          </article>
        ))}
      </div>
    </>
  );
}
