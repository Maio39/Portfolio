import { useTranslation } from 'react-i18next';

export default function Forest({ titleId }) {
  const { t } = useTranslation();
  return <><h2 id={titleId}>{t('stages.bosco.title')}</h2><p>{t('stages.bosco.text')}</p><p>{t('stages.bosco.work')}</p><p><span className="touch">{t('stages.bosco.touch')}</span></p></>;
}
