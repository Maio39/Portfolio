// Il luogo, senza grafica: sentiero, terreno, alberi, passo di chi guarda e rotta dell'aereo. Misure in metri, d = avanti (z = -d).
import * as THREE from 'three';
import { createRoute } from '../../look/flight';
const { smoothstep: ss, lerp, clamp } = THREE.MathUtils;
export const dice = (seed) => {
  const rnd = () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { rnd, rr: (a, b) => a + rnd() * (b - a), state: () => seed };   // state: per riprendere altrove dallo stesso punto
};
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y);
  let f = x - i, g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g);
};
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 9) * 0.17;

export const SUN = new THREE.Vector3(0.3, 0.33, -1).normalize(), LENGTH = 28, HALF = 0.62;
export const path = (d) => 0.75 * Math.sin(d * 0.17 + 0.35) - 0.26 + 0.028 * d + 1.5 * ss(d, 9, 26) * Math.sin((d - 9) * 0.11);
export const PATHW = (x, d) => { const e = Math.abs(x - path(d)) + (fbm(x * 1.3, d * 1.3) - 0.5) * 0.5; return 1 - ss(e, HALF * 0.75, HALF * 1.6); };
export const base = (x, d) => {
  const o = x - path(d), e = Math.abs(o);
  return 0.30 * ss(e, 0.5, 1.9) * (0.65 + 0.7 * fbm(x * 0.5 + 3, d * 0.5)) + 0.9 * ss(e, 3.5, 13) * fbm(x * 0.12, d * 0.12 + 4) + (fbm(x * 0.9, d * 0.9) - 0.5) * 0.13 * ss(e, 0.2, 1.4) + (noise(x * 2.3, d * 2.3) - 0.5) * 0.03;
};

// ---- chi guarda: passo regolare, occhi a 1,12 m (la quota del terreno è mediata, così non si sobbalza)
const level = (d) => { let s = 0; for (let i = -4; i <= 4; i++) s += base(path(d + i * 0.4), d + i * 0.4); return s / 9; };
export const walk = (p) => LENGTH * (ss(p, 0, 1) * 0.5 + p * 0.5);
export function eye(p, out) { const d = walk(p); return out.set(path(d) * (0.8 + 0.2 * ss(d, 2, 8)) - 0.12, level(d) + 1.12, -d); }
export function aim(p, out) { const d = walk(p), f = d + 7; return out.set(lerp(path(f) * 0.92, 0.05, 1 - ss(d, 0, 6)), level(f) + 1.16 + 0.10 * ss(p, 0.6, 1), -(d + lerp(7, 10, 1 - ss(d, 0, 6)))); }

// ---- alberi attorno a cui gira la rotta: posizione fissa. s = lato, o = distanza dal centro del sentiero
export const HEROES = [{ d: 12.2, o: -1.5, r: 0.17 }, { d: 20.6, o: 1.5, r: 0.17 }, { d: 28.6, o: -1.5, r: 0.16 }];
const FIRST = [[1.75, 3.0, 0.21], [-2.35, 4.7, 0.19], [-1.95, 8.4, 0.17], [2.75, 7.0, 0.17], [-4.3, 7.3, 0.2], [3.05, 11.2, 0.16]];
// Rotta: esce da dietro il primo tronco, poi va e viene sul sentiero e passa tre volte dietro un albero.
const bump = (d, a, b, c, e) => ss(d, a, b) * (1 - ss(d, c, e));
const swing = (d) => {
  let o = 0.42 - 0.72 * ss(d, 4.2, 6.6) + 0.55 * ss(d, 7, 9.5);
  HEROES.forEach((h, i) => { o += Math.sign(h.o) * [2.6, 2.1, 2.6][i] * bump(d, h.d - 1.9, h.d + 2.9, h.d + 3.0, h.d + 7.4); });
  return o;
};
// alla fine resta a sinistra: è il lato da cui l'aereo rientra nel luogo dopo
export const drift = (d) => swing(d) - 1.2 * ss(d, 30.5, 37);
const before = (d) => swing(d) + 2.3 * ss(d, 31.5, 40);   // la prima rotta: gli alberi sono piantati attorno a questa
export const height = (d) => 0.62 + 0.30 * (1 - ss(d, 1, 4)) + 0.10 * Math.sin(d * 0.55) + 0.22 * HEROES.reduce((a, h) => a + bump(d, h.d - 1, h.d + 2.2, h.d + 2.8, h.d + 6), 0) - 0.10 * ss(d, 32, 36);
const fly = (side) => {
  const points = [[2.95, 1.35, -1.2], [2.52, 1.14, -2.55]];
  for (let d = 3.6; d <= 38.5; d += 0.7) points.push([path(d) + side(d) + 1.1 * (1 - ss(d, 3.2, 4.8)), level(d) * 0.6 + base(path(d) + side(d), d) * 0.4 + height(d), -d]);
  return points;
};
export const ROUTE = fly(drift);

// quanto l'aereo sta avanti: cresce sempre, quindi rimpicciolisce sempre
export const lead = (p) => 4.2 + 1.0 * p + 1.4 * p * p + 0.6 * p ** 3;
export function pace(route, steps = 280) {
  const t = [], q = new THREE.Vector3(), c = new THREE.Vector3(); let k = 0.01;
  for (let i = 0; i <= steps; i++) { eye(i / steps, c); for (; k < 0.995; k += 0.0002) { route.at(k, q); if (-q.z + c.z > 0.5 && q.distanceTo(c) >= lead(i / steps)) break; } t.push(k); }
  for (let n = 0; n < 10; n++) for (let i = 1; i < steps; i++) t[i] = (t[i - 1] + 2 * t[i] + t[i + 1]) / 4;
  return (p) => { const x = clamp(p, 0, 1) * steps, i = Math.min(steps - 1, Math.floor(x)); return lerp(t[i], t[i + 1], x - i); };
}

const LANES = [[4.2, 0.62], [11.5, 0.42], [18.5, 0.42], [25, 0.42], [32, 0.5]];     // corsie dove il sole arriva sul sentiero
export function plant() {
  const { rnd, rr } = dice(7),
    T = [...FIRST.map(([x, d, r]) => ({ x, d, r })), ...HEROES.map((h) => ({ x: path(h.d) + h.o, d: h.d, r: h.r, hero: true }))],
    R = createRoute(fly(before)),
    q = new THREE.Vector3(),
    air = [];
  for (let i = 0; i <= 400; i++) { R.at(i / 400, q); air.push([q.x, -q.z]); }
  const clear = (x, d, m) => T.every((t) => (t.x - x) ** 2 + (t.d - d) ** 2 > m * m),
    sky = (x, d) => air.every(([a, b]) => (a - x) ** 2 + (b - d) ** 2 > 0.5625),
    sun = (x, d) => LANES.every(([l, w]) => d < l + 3.2 || Math.abs(x - 0.3 * (d - l) - path(l)) > w);
  const add = (x, d, m) => { if (Math.abs(x - path(d)) > 1.4 && clear(x, d, m) && sky(x, d) && sun(x, d)) T.push({ x, d, r: rr(0.11, 0.2) }); };
  for (let i = 0; i < 900; i++) { const d = rr(8, 52); add(path(d) + rr(1.5, 5.5) * (rnd() < 0.5 ? -1 : 1), d, 2.9); }                  // vicino al sentiero
  for (let i = 0; i < 5200; i++) { const d = rr(8, 88), w = 9 + Math.min(d, 50) * 0.5; add(path(Math.min(d, 60)) + rr(-w, w), d, 2.7 + d * 0.022); }
  { const t = T.find((t) => Math.hypot(t.x - 5, t.d - 16.01) < 0.05); if (t) t.x -= 0.35; } // chiude una fessura di luce verticale tra due tronchi, all'inizio
  T.forEach((t) => { t.y = base(t.x, t.d) - 0.02; t.near = Math.abs(t.x - path(t.d)) < 3; t.k = rnd(); t.a = rnd() * 6.283; t.lean = [rr(-0.025, 0.025), rr(-0.02, 0.02)]; });
  return T.sort((a, b) => a.d - b.d);
}
