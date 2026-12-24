import { useEffect, useState } from 'react';
import { currentStage } from '../engine/anchor';

// Tappa corrente mentre si scorre; tiene aggiornato l'indirizzo senza riempire la cronologia.
export function useStage(first, key) {
  const [stage, setStage] = useState(first);
  useEffect(() => {
    let asked = false;
    const read = () => {
      asked = false;
      const id = currentStage();
      if (!id) return;
      setStage(id);
      const { pathname, search, hash } = window.location;
      if (hash !== `#${id}` && (hash || id !== first)) window.history.replaceState(null, '', `${pathname}${search}#${id}`);
    };
    const onScroll = () => { if (!asked) { asked = true; requestAnimationFrame(read); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [first, key]);
  return stage;
}
