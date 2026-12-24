import { useTranslation } from 'react-i18next';

// Il cerchio del respiro arriva con la scena del lago (fase C).
export default function Meditation({ titleId }) {
  const { t } = useTranslation();
  return <><h2 id={titleId}>{t('stages.meditazione.title')}</h2><p>{t('stages.meditazione.text')}</p></>;
}
