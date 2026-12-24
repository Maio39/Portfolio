import { useTranslation } from 'react-i18next';

export default function Rail({ stages, stage }) {
  const { t } = useTranslation();
  return (
    <nav className="rail" aria-label={t('nav.stages')}>
      {stages.map((s) => <a key={s.id} href={`#${s.id}`} aria-current={stage === s.id ? 'location' : undefined}><span>{t(`stages.${s.id}.name`)}</span></a>)}
    </nav>
  );
}
