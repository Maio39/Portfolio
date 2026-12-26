import { useEffect, useSyncExternalStore } from 'react';
import { focus } from '../engine/focus';

const watch = (fn) => focus.subscribe(fn), read = () => focus.value;

// Che cosa si sta guardando da vicino nella scena. Esc allontana, e così uscire dalla pagina.
export function useNear() {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') focus.set(null); };
    window.addEventListener('keydown', onKey); return () => { window.removeEventListener('keydown', onKey); focus.set(null); };
  }, []);
  return [useSyncExternalStore(watch, read), (what) => focus.set(focus.value === what ? null : what)];
}
