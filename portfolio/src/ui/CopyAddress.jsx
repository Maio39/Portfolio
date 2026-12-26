import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

// "Copia indirizzo": conferma a schermo e a voce. Se il browser nega la copia, l'indirizzo resta selezionato, pronto da copiare a mano.
export default function CopyAddress({ email }) {
  const { t } = useTranslation(), address = useRef(null), [said, say] = useState('');
  useEffect(() => { if (said !== 'copied') return undefined; const timer = setTimeout(() => say(''), 4000); return () => clearTimeout(timer); }, [said]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(email); say('copied'); } catch { window.getSelection().selectAllChildren(address.current); say('copyFailed'); }
  };
  return (
    <p className="address">
      <span ref={address}>{email}</span>
      <button type="button" className="button" onClick={copy}>{t('contact.copy')}</button>
      <span role="status">{said && t(`contact.${said}`)}</span>
    </p>
  );
}
