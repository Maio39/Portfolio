// Il terreno della cresta: solo numeri, così può girare nel processo a parte.
import * as THREE from 'three';
import { gridBands } from '../../look/grid';
import { noise } from '../forest/place';
import { crest, ground } from './place';

const { clamp, smoothstep: ss } = THREE.MathUtils;

// Il terreno: maglia fitta sul crinale, larga lontano. m = (luce che arriva negli incavi, erba, sentiero).
export async function terrain({ small }, pause = async () => {}) {
  const W = small ? 130 : 210, L = small ? 280 : 470, D0 = -7, D1 = 92, n = (W + 1) * (L + 1), pos = new Float32Array(n * 3), m = new Float32Array(n * 3), N = new Float32Array(n * 3), H = new Float32Array(n);
  const along = (j) => { const v = j / L; return D0 + (D1 - D0) * (0.32 * v + 0.68 * v * v); }, across = (i) => { const u = (i / W) * 2 - 1; return 46 * (0.13 * u + 0.87 * u ** 3); };
  for (let j = 0; j <= L; j++) {
    const d = along(j), c = crest(clamp(d, -10, 80));
    for (let i = 0; i <= W; i++) { const k = j * (W + 1) + i, x = c + across(i); H[k] = ground(x, d); pos[k * 3] = x; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = -d; }
    if (j % 2 === 0) await pause();
  }
  await pause();
  const at = (i, j) => clamp(j, 0, L) * (W + 1) + clamp(i, 0, W);
  for (let j = 0; j <= L; j++) {
    const d = along(j);
    for (let i = 0; i <= W; i++) {
      const k = at(i, j), x = pos[k * 3], h = H[k]; let shut = 0;
      // quanto cielo è coperto da ciò che sta attorno, a tre distanze
      for (const r of [2, 5, 11]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = at(i + a * r, j + b * r), far = Math.hypot(pos[q * 3] - x, pos[q * 3 + 2] + d) + 1e-3; shut += Math.max(0, (H[q] - h) / Math.hypot(far, H[q] - h)); }
      const l = at(i - 1, j), e = at(i + 1, j), f = at(i, j + 1), g = at(i, j - 1), sx = (H[e] - H[l]) / (pos[e * 3] - pos[l * 3] || 1), sz = (H[f] - H[g] - sx * (pos[f * 3] - pos[g * 3])) / (pos[g * 3 + 2] - pos[f * 3 + 2] || 1), far = Math.hypot(sx, 1, sz), slope = Math.hypot(sx, sz), o = Math.abs(x - crest(d));
      N[k * 3] = -sx / far; N[k * 3 + 1] = 1 / far; N[k * 3 + 2] = sz / far; m[k * 3] = 1 - clamp(shut / 7, 0, 0.85);
      m[k * 3 + 1] = green(x, d) * (1 - ss(slope, 0.45, 0.85)); m[k * 3 + 2] = 1 - ss(o + (noise(x * 1.6, d * 1.6) - 0.5) * 0.45, 0.32, 0.72);
      m[k * 3 + 2] *= 1 - 0.85 * ss(d, 34, 50);
    }
    if (j % 4 === 0) await pause();
  }
  return gridBands({ position: [pos, 3], normal: [N, 3], m0: [m, 3] }, W + 1, L + 1, { flip: true }).map((g) => ({ ...Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, a.array])), index: g.index.array }));
}
// dove cresce l'erba: ai lati del sentiero, a chiazze
export const green = (x, d) => { const o = Math.abs(x - crest(d)); return ss(noise(x * 0.42 + 3, d * 0.42) * 0.65 + noise(x * 1.1, d * 1.1 + 8) * 0.35, 0.36, 0.6) * ss(o, 0.45, 0.9) * (1 - ss(o, 3, 7)) * (1 - 0.8 * ss(d, 34, 58)); };
