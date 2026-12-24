import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { breath } from '../../engine/breath';
import Breath from '../Breath';

const onBreath = (v) => { breath.value = v; };

// Prima ci si ferma; quando l'aereo si posa compare l'invito a respirare.
export default function Meditation({ titleId }) {
  const { t } = useTranslation(), how = useRef(null), [landed, setLanded] = useState(false);
  useEffect(() => {
    const read = () => { const s = how.current?.closest('section')?.getBoundingClientRect(); if (s) setLanded(s.height > 0 && (window.innerHeight / 2 - s.top) / s.height > 0.55); };
    read(); window.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, []);
  return (
    <>
      <h2 id={titleId}>{t('stages.meditazione.title')}</h2>
      <p>{t('stages.meditazione.text')}<span className="touch"> {t('stages.meditazione.touch')}</span></p>
      <p id="respiro" ref={how} className="breathe" data-shown={landed || undefined}><strong>{t('stages.meditazione.breathe')}.</strong> {t('stages.meditazione.how')}</p>
      <Breath onChange={onBreath} shown={landed} describedBy="respiro" />
    </>
  );
}
