import { useEffect, useState } from 'react';

// Quale di "count" testi leggere, secondo il punto della tappa in cui si è. reach(i) porta la pagina al testo i (per la tastiera).
export function useTurn(ref, count) {
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const read = () => { const r = ref.current?.closest('section')?.getBoundingClientRect(); if (r?.height) setTurn(Math.max(0, Math.min(count - 1, Math.floor(((window.innerHeight / 2 - r.top) / r.height) * count)))); };
    read(); window.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, [ref, count]);
  const reach = (i) => {
    const s = ref.current?.closest('section'); if (i === turn || !s?.closest('.live')) return;
    const r = s.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top + (r.height * (i + 0.5)) / count - window.innerHeight / 2, behavior: 'instant' });
  };
  return [turn, reach];
}
