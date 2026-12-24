import { useTranslation } from 'react-i18next';

// L'elenco dei viaggi arriva con la scena della Terra (fase F).
export default function World({ titleId }) {
  const { t } = useTranslation();
  return <><h2 id={titleId}>{t('stages.mondo.title')}</h2><p>{t('stages.mondo.text')}</p></>;
}
