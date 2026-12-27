import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { CREDITS } from '../content/credits';

const Out = ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

export default function Credits() {
  const { t } = useTranslation(), box = useRef(null);
  return (
    <>
      <button type="button" className="credits-open" onClick={() => box.current.showModal()}>{t('credits.title')}</button>
      <dialog ref={box} className="credits" aria-labelledby="crediti-titolo" onClick={(e) => { if (e.target === box.current) box.current.close(); }}>
        <div>
          <h2 id="crediti-titolo">{t('credits.title')}</h2>
          <p>{t('credits.dawn')}: <Out href={CREDITS.dawn}>Pexels</Out></p>
          <p>{t('credits.woods')}: <Out href={CREDITS.woods}>Poly Haven (CC0)</Out></p>
          <p>{t('credits.animals')} <Out href={CREDITS.licence}>CC BY 4.0</Out>:</p>
          <ul>{CREDITS.animals.map((c) => <li key={c.id}>{t(`credits.${c.id}`)}: <Out href={c.url}>{c.by}</Out></li>)}</ul>
          <button type="button" className="button" onClick={() => box.current.close()}>{t('nav.close')}</button>
        </div>
      </dialog>
    </>
  );
}
