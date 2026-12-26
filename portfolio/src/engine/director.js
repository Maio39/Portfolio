// Dal punto in cui si è nella pagina alla tappa, alla scena e a quanto velo serve.
// layout = { vh, stages: [{ id, scene, span, top, height }] }. Si legge a metà schermo.
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x, a, b) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

const edges = ({ vh, stages }, i) => {
  const s = stages[i], half = vh / 2;
  return [i ? s.top : s.top + half, i < stages.length - 1 ? s.top + s.height : s.top + s.height - half];
};

export function locate(scrollY, layout) {
  const { vh, stages } = layout, line = scrollY + vh / 2;
  let i = stages.findLastIndex((s) => s.top <= line); if (i < 0) i = 0;
  const [a, b] = edges(layout, i), s = stages[i], local = clamp((line - a) / Math.max(1, b - a));
  const before = stages[i - 1], after = stages[i + 1];
  const prev = before && before.scene !== s.scene ? before.scene : null, next = after && after.scene !== s.scene ? after.scene : null;
  // il velo è pieno al cambio di luogo e si apre entro meno di mezzo schermo
  const cover = (edge) => 1 - smooth(Math.abs(line - edge) / vh, 0.05, 0.42);
  const veil = Math.max(prev ? cover(a) : 0, next ? cover(b) : 0);
  return { stage: s.id, local, scene: s.scene, sceneP: s.span[0] + (s.span[1] - s.span[0]) * local, prev, next, veil };
}

export function yOf({ stage, local }, layout) {
  const i = Math.max(0, layout.stages.findIndex((s) => s.id === stage)), [a, b] = edges(layout, i);
  return a + (b - a) * local - layout.vh / 2;
}

// Quale altra scena tenere pronta. null = tenere quella che c'è già.
export const nearScene = ({ local, prev, next }) => (local > (prev ? 0.35 : 0.1) ? next : local < 0.25 ? prev : null);

export function measureLayout(stages) {
  return { vh: window.innerHeight, stages: stages.flatMap((s) => {
    const r = document.getElementById(s.id)?.getBoundingClientRect();
    return r ? [{ ...s, top: r.top + window.scrollY, height: r.height }] : [];
  }) };
}
