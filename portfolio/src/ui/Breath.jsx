import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const IN = 4, OUT = 5, DRAG = 12;          // secondi per inspirare ed espirare; pixel oltre i quali si sta scorrendo
const isKey = (e) => e.key === ' ' || e.key === 'Enter';

// Tieni premuto per inspirare, lascia per espirare. Facoltativo: non blocca mai lo scorrimento.
export default function Breath({ onChange, shown = true, describedBy }) {
  const { t } = useTranslation(), button = useRef(null), air = useRef({ value: 0, hold: false, from: null, raf: 0, last: 0 }), tell = useRef(onChange);
  const [phase, setPhase] = useState('hold'), [count, setCount] = useState(0);
  useEffect(() => { tell.current = onChange; }, [onChange]);

  const step = useCallback((now) => {
    const a = air.current, dt = a.last ? Math.min((now - a.last) / 1000, 0.1) : 0; a.last = now;
    a.value = Math.min(1, Math.max(0, a.value + dt * (a.hold ? 1 / IN : -1 / OUT)));
    button.current?.style.setProperty('--b', (a.value * a.value * (3 - 2 * a.value)).toFixed(3)); tell.current?.(a.value);
    if (a.hold && a.value === 1) setPhase('full');
    if (!a.hold && a.value === 0) { setPhase('hold'); a.raf = 0; a.last = 0; return; }
    a.raf = requestAnimationFrame(step);
  }, []);
  const press = (y) => { const a = air.current; if (a.hold) return; a.hold = true; a.from = y; setPhase('in'); if (!a.raf) a.raf = requestAnimationFrame(step); };
  const release = useCallback(() => {
    const a = air.current; if (!a.hold) return;
    a.hold = false; a.from = null; setPhase(a.value > 0.12 ? 'out' : 'hold'); if (a.value > 0.6) setCount((n) => n + 1);
  }, []);
  useEffect(() => {
    const a = air.current; document.addEventListener('visibilitychange', release);
    return () => { document.removeEventListener('visibilitychange', release); cancelAnimationFrame(a.raf); Object.assign(a, { raf: 0, last: 0, value: 0, hold: false }); tell.current?.(0); };
  }, [release]);

  return (
    <>
      <button
        ref={button} type="button" className="breath" data-shown={shown || undefined} data-on={phase === 'in' || phase === 'full' || undefined} aria-describedby={describedBy}
        onPointerDown={(e) => { if (e.button) return; press(e.clientY); if (e.pointerType !== 'touch') try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ } }}
        onPointerMove={(e) => { const { from } = air.current; if (from !== null && Math.abs(e.clientY - from) > DRAG) release(); }}
        onPointerUp={release} onPointerCancel={release} onBlur={release} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (!isKey(e)) return; e.preventDefault(); if (!e.repeat) press(null); }}
        onKeyUp={(e) => { if (isKey(e)) { e.preventDefault(); release(); } }}
      >
        <span aria-hidden="true" /><b>{t(`breath.${phase}`)}</b><i>{count > 0 && t('breath.count', { count })}</i>
      </button>
      <p className="sr" aria-live="polite">{phase !== 'hold' && t(`breath.${phase}`)}</p>
    </>
  );
}
