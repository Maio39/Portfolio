import { useEffect, useRef } from 'react';
import { opening } from '../engine/opening';

// Lo sfondo 3D. Il motore si scarica a parte: testo e menu non lo aspettano mai.
export default function Backdrop({ scenes, stages }) {
  const root = useRef(null);
  useEffect(() => {
    let stage, gone = false;
    import('../engine/stage').then(({ createStage }) => { if (!gone) stage = createStage(root.current, { scenes, stages, hold: () => opening.get().on, onProgress: opening.progress }); })
      .catch((error) => { console.warn('Sfondo 3D non disponibile', error); opening.end(); if (!gone && root.current) root.current.classList.add('flat'); });
    return () => { gone = true; stage?.dispose(); };
  }, [scenes, stages]);
  return <div ref={root} className="backdrop" aria-hidden="true"><div data-back="" /><canvas /><div data-veil="" /><div className="scrim" /><div className="before" /></div>;
}
