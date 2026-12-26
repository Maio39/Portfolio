import * as THREE from 'three';
import { STAGES } from '../content/stages';

// Una sola giornata. Ogni riga è la luce a metà della tappa; tra una tappa e l'altra si sfuma.
// veil: nebbia che copre i passaggi; haze: aria lontana; sun: luce diretta; shade: ombre.
const HOURS = {
  alba:        { veil: '#EDB370', haze: '#D9954E', sun: '#FFB566', shade: '#3A2412', sunElevation: 4,   exposure: 1.0 },
  mondo:       { veil: '#BFD0DC', haze: '#9DB6C8', sun: '#FFE3BD', shade: '#2B3A4C', sunElevation: 18,  exposure: 1.0 },
  bosco:       { veil: '#EBBF84', haze: '#D4A265', sun: '#FFC47C', shade: '#3A2B18', sunElevation: 30,  exposure: 1.0 },
  sentiero:    { veil: '#DDE3E0', haze: '#B9C8CC', sun: '#FFF1DA', shade: '#45525A', sunElevation: 55,  exposure: 1.05 },
  salita:      { veil: '#EBD9B5', haze: '#D0BD98', sun: '#FFE4B8', shade: '#4A4436', sunElevation: 40,  exposure: 1.05 },
  progetti:    { veil: '#EDB878', haze: '#DB9F62', sun: '#FFBE73', shade: '#3E2E2A', sunElevation: 7,   exposure: 1.0 },
  meditazione: { veil: '#D9905F', haze: '#C97F58', sun: '#FFB16F', shade: '#2C2230', sunElevation: 1.8, exposure: 1.0 },
  contatti:    { veil: '#1B2233', haze: '#27314A', sun: '#5E70A8', shade: '#11131D', sunElevation: -5,  exposure: 0.9 },
};
// Il cielo dipinto, in luce lineare: orizzonte verso il sole e dalla parte opposta, fascia di mezzo, in alto.
const NOON = { glow: [0.95, 0.92, 0.84], dusk: [0.62, 0.70, 0.76], glowMid: [0.66, 0.76, 0.84], duskMid: [0.40, 0.55, 0.72], zenith: [0.14, 0.32, 0.62] };
const SKIES = {
  sentiero:    { glow: [0.98, 0.96, 0.90], dusk: [0.60, 0.72, 0.82], glowMid: [0.58, 0.74, 0.90], duskMid: [0.27, 0.47, 0.76], zenith: [0.075, 0.225, 0.56] },
  salita:      { glow: [1.10, 0.86, 0.58], dusk: [0.55, 0.58, 0.62], glowMid: [0.80, 0.72, 0.62], duskMid: [0.40, 0.48, 0.60], zenith: [0.15, 0.30, 0.54] },
  progetti:    { glow: [1.22, 0.66, 0.30], dusk: [0.48, 0.42, 0.44], glowMid: [0.80, 0.54, 0.40], duskMid: [0.38, 0.37, 0.46], zenith: [0.13, 0.24, 0.42] },
  meditazione: { glow: [1.10, 0.44, 0.15], dusk: [0.36, 0.27, 0.33], glowMid: [0.62, 0.34, 0.27], duskMid: [0.30, 0.27, 0.36], zenith: [0.10, 0.17, 0.30] },
  contatti:    { glow: [0.060, 0.070, 0.130], dusk: [0.030, 0.042, 0.090], glowMid: [0.034, 0.046, 0.100], duskMid: [0.020, 0.030, 0.070], zenith: [0.008, 0.013, 0.034] },
};
const NIGHT = { contatti: 1 };
const SKY = Object.keys(NOON), COLORS = ['veil', 'haze', 'sun', 'shade', ...SKY], NUMBERS = ['sunElevation', 'exposure', 'night'];
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const parsed = Object.fromEntries(Object.entries(HOURS).map(([id, h]) => [id, {
  ...h, night: NIGHT[id] ?? 0, ...Object.fromEntries(COLORS.map((k) => [k, h[k] ? new THREE.Color(h[k]) : new THREE.Color().fromArray((SKIES[id] ?? NOON)[k])])),
}]));

export function dayAt(stageId, local, stages = STAGES) {
  const k = clamp(stages.findIndex((s) => s.id === stageId) + clamp(local, 0, 1) - 0.5, 0, stages.length - 1);
  const i = Math.min(Math.floor(k), stages.length - 2), f = smoothstep(k - i, 0, 1), a = parsed[stages[i].id], b = parsed[stages[i + 1].id], out = {};
  COLORS.forEach((c) => { out[c] = a[c].clone().lerp(b[c], f); });
  NUMBERS.forEach((n) => { out[n] = lerp(a[n], b[n], f); });
  return out;
}

const skyName = (k) => `u${k[0].toUpperCase()}${k.slice(1)}`;

// Valori condivisi da tutti i materiali di una scena.
export const createLight = () => ({
  t: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, mir: { value: 1 },
  uVeil: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 0.3, -1).normalize() }, uExposure: { value: 1 },
  uLamp: { value: new THREE.Vector4() }, uPage: { value: new THREE.Matrix4() }, uNight: { value: 0 }, uBreath: { value: 0 }, ...Object.fromEntries(SKY.map((k) => [skyName(k), { value: new THREE.Color() }])),
});

export function setLight(light, day) {
  light.uVeil.value.copy(day.veil); light.uHaze.value.copy(day.haze); light.uSun.value.copy(day.sun); light.uShade.value.copy(day.shade);
  SKY.forEach((k) => light[skyName(k)].value.copy(day[k]));
  light.uExposure.value = day.exposure; light.uNight.value = day.night;
}
