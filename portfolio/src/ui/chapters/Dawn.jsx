import { useTranslation } from 'react-i18next';
import { urlFor } from '../mode';

export default function Dawn({ titleId, nextId, brief, openMode }) {
  const { t } = useTranslation();
  return (
    <>
      <h1 id={titleId}>{t('stages.alba.title')}</h1>
      <p className="role">{t('stages.alba.role')}</p>
      <p>{t('stages.alba.text')}{!brief && ` ${t('stages.alba.journey')}`}</p>
      {!brief && (
        <p className="actions">
          <a className="button primary" href={`#${nextId}`}>{t('stages.alba.start')}</a>
          <a className="button" href={urlFor(true)} onClick={(e) => openMode(e, true)}>{t('stages.alba.short')}</a>
        </p>
      )}
    </>
  );
}
