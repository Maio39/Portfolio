// Nitidezza che si adatta al computer: prima la fluidità, poi i dettagli.
const MIN = 0.85;
export function nextDpr({ fps, dpr, cap }) {
  if (fps < 57) return Math.max(MIN, Math.min(dpr * 0.88, dpr * Math.sqrt(fps / 60)));
  return fps > 58.5 ? Math.min(cap, dpr + 0.1) : dpr;
}

// Se neppure al minimo si guadagna fluidità, il limite non sono i pixel (per esempio il risparmio
// energetico ferma tutto a 30 fotogrammi): si torna nitidi e non si riprova.
// Decide una volta ogni 45 fotogrammi. Se una risalita fa rallentare, quel livello non si riprova.
export function createQuality(cap) {
  let n = 0, sum = 0, rose = false, top = cap, from = null, held = false;
  const q = {
    dpr: cap,
    limit(max) { if (max !== top) { held = false; from = null; } top = max; q.dpr = Math.min(q.dpr, max); q.pause(); },
    pause() { n = 0; sum = 0; },
    frame(ms) {
      if (ms > 250) return q.pause();                  // scheda nascosta o computer in pausa
      sum += ms; if (++n < 45) return undefined;
      const was = q.dpr, fps = 1000 / (sum / n); q.pause();
      if (held) return undefined;
      if (fps >= 57) from = null; else from ??= { fps, dpr: was };
      if (from && was === MIN) {
        if (fps < from.fps * 1.08) { q.dpr = from.dpr; held = true; }
        return undefined;
      }
      q.dpr = nextDpr({ fps, dpr: was, cap: top });
      if (q.dpr < was && rose) top = q.dpr;
      rose = q.dpr > was || (rose && q.dpr === was);
      return undefined;
    },
  };
  return q;
}

// Sugli schermi grandi si limita il numero totale di pixel, non solo la densità.
export const dprCap = ({ width, height, small, density }) => Math.max(MIN, Math.min(density, small ? 1.75 : 2, Math.sqrt(3.6e6 / Math.max(1, width * height))));
