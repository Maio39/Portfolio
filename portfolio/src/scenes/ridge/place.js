// La cresta, senza grafica: crinale, pile di pietre, passo di chi guarda e rotta dell'aereo. Misure in metri, d = avanti (z = -d).
import * as THREE from 'three';
import { facts } from '../../content/facts';
import { TRAIL_END } from '../../engine/trail';
import { createRoute } from '../../look/flight';
import { fbm, noise } from '../forest/place';

const { smoothstep: ss, lerp, clamp } = THREE.MathUtils;
const ridged = (x, y) => 1 - Math.abs(2 * noise(x, y) - 1);

export const SUN = new THREE.Vector3(-0.66, 1.02, -0.42).normalize();     // le ombre si disegnano una volta: il sole qui sta fermo
export const SEA = -0.7;                                                   // quota del mare di nebbia
export const WORK = 0.55;                                                  // fin qui il sentiero, poi la salita

// ---- crinale
const bend = (d) => 1.05 * Math.sin(d * 0.15 + 0.4) + 0.3 * Math.sin(d * 0.36 + 1.1);
export const crest = (d) => bend(d) - bend(1);
export const height = (d) => 6.4 + 0.045 * d + 0.16 * Math.sin(d * 0.41) + 11.5 * ss(d, 25, 70) - 15 * ss(d, 71, 88);
// cime minori che spuntano dalla nebbia: [x, d, quota, larghezza]
const PEAKS = [[-17, 34, 5.6, 11], [-31, 52, 8.2, 15], [23, 42, 5.0, 12], [35, 66, 8.6, 17], [-13, 66, 4.6, 9], [15, 22, 1.7, 6.5]];

export function ground(x, d) {
  const o = x - crest(d), side = o < 0 ? -1 : 1, w = (side < 0 ? 1.05 : 1.6) + 0.7 * noise(d * 0.33 + side * 9.3, 3.1), e = Math.max(Math.abs(o) - w, 0), a = Math.abs(o);
  let y = height(d);
  if (e > 0) {
    const steep = (side < 0 ? 1.12 : 0.86) * (0.72 + 0.65 * noise(d * 0.17 + side * 31.7, e * 0.06));
    y += -steep * (Math.sqrt(e * e + 0.7) - 0.837) + (ridged(d * 0.21 + e * 0.035 + side * 4, side * 5.3) - 0.55) * Math.min(e * 0.5, 3.4);
    y += (fbm(x * 0.5, d * 0.5 + 40) - 0.5) * 1.9 * ss(e, 0.2, 3.4) + (ridged(x * 1.25 + 7, d * 1.25) - 0.6) * 0.55 * ss(e, 0, 1.8);
  }
  for (const [px, pd, top, r] of PEAKS) {
    const q = Math.hypot((x - px) * 1.15, (d - pd) * 0.8) / r; if (q > 1.5) continue;
    y = Math.max(y, top + 3 - q * (top + 6) * (0.72 + 0.5 * ridged(Math.atan2(d - pd, x - px) * 1.4 + px, q * 0.8)) + (fbm(x * 0.45, d * 0.45) - 0.5) * 2.6 - 1.4);
  }
  // strati di roccia: gradoni inclinati e spezzati, più netti dove il fianco è nudo
  const layer = ss(e, 0.1, 1.6) * ss(noise(x * 0.31 + 9, d * 0.31), 0.25, 0.65);
  if (layer > 0) { const tall = 0.95, s = (y + 0.34 * x + 0.16 * d + 1.5 * fbm(x * 0.21, d * 0.21 + 7)) / tall, f = s - Math.floor(s); y += (Math.floor(s) + ss(f, 0.3, 0.78) - s) * tall * 0.75 * layer; }
  // spigoli e canali a tre grandezze: da lontano la parete resta rotta, mai liscia
  if (e > 0) y += ((ridged(x * 0.62 + 3, d * 0.5) - 0.5) * 1.15 + (ridged(x * 1.7, d * 1.4 + 5) - 0.5) * 0.5 + (ridged(x * 3.9 + 2, d * 3.4) - 0.5) * 0.16) * ss(e, 0.1, 2.2);
  // in cima: gobbe basse ai lati, al centro il terreno battuto dai passi
  y += (fbm(x * 0.8, d * 0.8) - 0.5) * 0.42 * ss(a, 0.35, 1.5) + (noise(x * 3.1, d * 3.1) - 0.5) * 0.05 * ss(a, 0.2, 0.7) - 0.05 * (1 - ss(a, 0.25, 0.7));
  return Math.max(y, SEA - 3.5);
}

// il crinale è diviso in tratti: si disegnano solo quelli davanti a chi guarda
export const BAND = 9;
export const bandOf = (d) => Math.max(0, Math.floor((d + 5) / BAND));

// ---- tre pile, dalla più recente: 2023, 2022, 2021
const STEP = 8.5, BACK = 3.05;             // passi tra una pila e l'altra, distanza da cui la si guarda
export const CAIRNS = [0, 1, 2].map((i) => { const d = 4.05 + i * STEP; return { d, x: crest(d) + 1.12 }; });
export const cairnProgress = (i) => ((i + 0.5) / 3) * WORK;
const COUNT = facts.tech.length, PACE = 26;         // sassi della salita, metri percorsi nella salita
export const AHEAD = 3.2;
const turnOf = (p) => (Math.min(p, WORK) / WORK) * 3 - 0.5;

// ---- chi guarda: cammina, e davanti a ogni pila rallenta quasi fino a fermarsi
export function walk(p) {
  const x = turnOf(p), d = CAIRNS[0].d - BACK + STEP * (x - (0.82 * Math.sin(2 * Math.PI * x)) / (2 * Math.PI)); if (p <= WORK) return d;
  const q = (p - WORK) / (1 - WORK); return d + PACE * (q - (0.35 * TRAIL_END * Math.sin(2 * Math.PI * ((q / TRAIL_END) * COUNT - 0.5))) / (2 * Math.PI * COUNT)) + 0.42 * (1 - Math.exp(-q / 0.15));
}

// ---- dieci sassi a destra del sentiero, uno per tecnologia: al suo turno ognuno sta a pochi passi
export const gearProgress = (i) => WORK + ((1 - WORK) * TRAIL_END * (i + 0.5)) / COUNT;
const EDGE = 0.95;
export const GEAR = Array.from({ length: COUNT }, (_, i) => { const d = walk(gearProgress(i)) + AHEAD; return { d, x: crest(d) + EDGE + 0.1 * Math.sin(i * 2.4), size: 0.235 + 0.03 * Math.sin(i * 1.7 + 1) }; });
const level = (d) => { let s = 0; for (let i = -4; i <= 4; i++) s += ground(crest(d + i * 0.35), d + i * 0.35); return s / 9; };
export const eye = (p, out) => { const d = walk(p); return out.set(crest(d) - 0.12, level(d) + 1.42, -d); };
const pull = (p) => { const x = turnOf(p), i = Math.round(x); return i < 0 || i > 2 || p > WORK ? [0, 0] : [i, 1 - ss(Math.abs(x - i), 0.04, 0.5)]; };
const a = new THREE.Vector3();
// Girata e inclinazione. at = dove deve stare la pila sullo schermo (-1..1), half = mezza apertura orizzontale in tangente.
export function look(p, from, { at, half, pitch }) {
  const d = walk(p), f = d + 7, away = Math.atan2(-(crest(f) - from.x), 7), [i, k] = pull(p), c = CAIRNS[i], rise = (level(f) - level(d)) / 7;
  const yaw = Math.atan2(-(c.x - from.x), c.d - d) + Math.atan(at * half);
  a.set(lerp(away, yaw, k), pitch + 0.75 * Math.max(0, rise) * (1 - k), 0); if (p <= WORK - 0.045) return a;
  // salita: lo sguardo segue il bordo del sentiero, dove stanno i sassi
  const m = d + AHEAD, climb = ss(p, WORK - 0.045, WORK + 0.018), tall = half < 0.35;
  a.x = lerp(a.x, Math.atan2(-(crest(m) + EDGE - from.x), AHEAD) + Math.atan((tall ? 0.3 : 0.36) * half), climb);
  a.y = lerp(a.y, Math.atan2(level(m) + 0.2 - from.y, Math.hypot(crest(m) + EDGE - from.x, AHEAD)) + (tall ? 0.02 : 0.15), climb); return a;
}

// ---- rotta: entra da sinistra, gira dietro a ogni pila e alla fine se ne va a sinistra, oltre la cima
const at = (x, d, h) => [x, level(d) * 0.5 + ground(x, d) * 0.5 + h, -d];
export const ROUTE = [
  at(crest(-1.4) - 3.4, -1.4, 1.7), at(crest(0.2) - 2, 0.2, 1.1),
  ...CAIRNS.flatMap(({ x, d }, i) => [...(i ? [at(x - 1.6, d - 2.2, 0.95)] : []), at(x - 1.02, d - 0.95, 0.84), at(x + 0.05, d + 0.72, 0.66), at(x + 0.8, d + 2.1, 1), at(x + 0.62, d + 3.5, i < 2 ? 1.25 : 0.9), ...(i < 2 ? [at(x - 0.35, d + 5, 1.2)] : [])]),
  // lungo la salita cuce i sassi uno all'altro, rasente al terreno: così disegna il profilo del crinale
  ...GEAR.flatMap(({ x, d }, i) => [at(x + 0.12, d + 0.42, 0.44), ...(i < COUNT - 1 ? [at(crest((d + GEAR[i + 1].d) / 2 + 0.2) + 0.92, (d + GEAR[i + 1].d) / 2 + 0.2, 0.62)] : [])]),
  ...[56, 60, 64].map((d, i) => at(crest(d) + (i % 2 ? 1.25 : 0.6), d, 1 + i * 0.05)), at(crest(68) - 1.2, 68, 2.7), at(crest(71) - 3.4, 71, 4), at(crest(74) - 6.5, 74, 9),
];

// quanto l'aereo sta avanti: cresce sempre, quindi rimpicciolisce sempre
export const lead = (p) => 3.55 + 6 * p + 6 * p * p + 5 * p ** 3;
export function pace(route = createRoute(ROUTE, 1400), steps = 320) {
  const t = [], eyes = [], q = new THREE.Vector3(); for (let i = 0; i <= steps; i++) eyes.push(eye(i / steps, new THREE.Vector3()));
  const away = (k, i) => { route.at(k, q); return eyes[i].z - q.z > 0.5 ? q.distanceTo(eyes[i]) : 0; };
  let k = 0.002; for (let i = 0; i <= steps; i++) { while (k < 0.995 && away(k, i) < lead(i / steps)) k += 0.0002; t.push(k); }
  // smussando, nelle curve l'aereo si riavvicinerebbe un poco: si corregge e si smussa di nuovo
  for (let round = 0; round < 6; round++) {
    for (let n = 0; n < (round < 5 ? 6 : 1); n++) for (let i = 1; i < steps; i++) t[i] = (t[i - 1] + 2 * t[i] + t[i + 1]) / 4;
    if (round < 5) for (let i = 1, most = 0; i < steps; i++) { t[i] = Math.max(t[i], t[i - 1]); while (t[i] < 0.995 && away(t[i], i) < Math.max(most, lead(i / steps))) t[i] += 0.0002; most = away(t[i], i); }
  }
  return (p) => { const x = clamp(p, 0, 1) * steps, i = Math.min(steps - 1, Math.floor(x)); return lerp(t[i], t[i + 1], x - i); };
}
