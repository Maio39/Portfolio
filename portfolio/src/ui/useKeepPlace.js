import { useEffect } from 'react';
import { locate, measureLayout, yOf } from '../engine/director';

// Ruotando il telefono o cambiando finestra si resta nello stesso punto della stessa tappa.
// Conta solo se cambiano le tappe: la barra del browser che va e viene non le tocca.
export function useKeepPlace(stages) {
  useEffect(() => {
    const shape = (l) => `${window.innerWidth} ${l.stages.map((s) => Math.round(s.height)).join()}`;
    let was = shape(measureLayout(stages)), place = null, held = window.innerWidth + window.innerHeight;
    const read = () => {
      if (window.innerWidth + window.innerHeight !== held) return;   // sta già cambiando formato: vale il punto di prima
      const layout = measureLayout(stages); was = shape(layout);
      if (layout.stages.length) place = locate(window.scrollY, layout);
    };
    const onResize = () => {
      held = window.innerWidth + window.innerHeight;
      const layout = measureLayout(stages), now = shape(layout);
      if (now === was) return;
      was = now;
      if (place && layout.stages.length) window.scrollTo({ top: yOf(place, layout), behavior: 'instant' });
    };
    window.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', onResize); };
  }, [stages]);
}
