import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useTurn } from '../useTurn';

const PARTS = ['terrain', 'path', 'team'];

// Il testo cambia lungo la camminata: prima il bosco, poi come lavoro.
export default function Forest({ titleId }) {
  const { t } = useTranslation(), list = useRef(null), [turn] = useTurn(list, PARTS.length + 1);
  return (
    <div className="stroll" ref={list}>
      <article data-turn={turn === 0 || undefined}><h2 id={titleId}>{t('stages.bosco.title')}</h2><p>{t('stages.bosco.text')}</p><p><span className="touch">{t('stages.bosco.touch')}</span></p></article>
      {PARTS.map((id, i) => <article key={id} data-turn={turn === i + 1 || undefined}><h3>{t(`stages.bosco.${id}.title`)}</h3><p>{t(`stages.bosco.${id}.text`)}</p></article>)}
    </div>
  );
}
