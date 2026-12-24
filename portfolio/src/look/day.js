import * as THREE from 'three';
import { STAGES } from '../content/stages';

// Una sola giornata. Ogni riga è la luce a metà della tappa; tra una tappa e l'altra si sfuma.
// veil: nebbia che copre i passaggi; haze: aria lontana; sun: luce diretta; shade: ombre.
const HOURS = {
  alba:        { veil: '#EDB370', haze: '#D9954E', sun: '#FFB566', shade: '#3A2412', sunElevation: 4,   exposure: 1.0 },
  mondo:       { veil: '#BFD0DC', haze: '#9DB6C8', sun: '#FFE3BD', shade: '#2B3A4C', sunElevation: 18,  exposure: 1.0 },
  bosco:       { veil: '#E9CF9C', haze: '#CDB47E', sun: '#FFD795', shade: '#3A3420', sunElevation: 30,  exposure: 1.0 },
  sentiero:    { veil: '#DDE3E0', haze: '#B9C8CC', sun: '#FFF1DA', shade: '#45525A', sunElevation: 55,  exposure: 1.05 },
  salita:      { veil: '#EBD9B5', haze: '#D0BD98', sun: '#FFE4B8', shade: '#4A4436', sunElevation: 40,  exposure: 1.05 },
  progetti:    { veil: '#EDB878', haze: '#DB9F62', sun: '#FFBE73', shade: '#3E2E2A', sunElevation: 16,  exposure: 1.0 },
  meditazione: { veil: '#D9905F', haze: '#C97F58', sun: '#FF9A52', shade: '#2C2230', sunElevation: 3,   exposure: 0.95 },
  contatti:    { veil: '#1B2233', haze: '#27314A', sun: '#8FA3D9', shade: '#11131D', sunElevation: -14, exposure: 0.8 },
};
const COLORS = ['veil', 'haze', 'sun', 'shade'], NUMBERS = ['sunElevation', 'exposure'];
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const parsed = Object.fromEntries(Object.entries(HOURS).map(([id, h]) => [id, { ...h, ...Object.fromEntries(COLORS.map((k) => [k, new THREE.Color(h[k])])) }]));

export function dayAt(stageId, local, stages = STAGES) {
  const k = clamp(stages.findIndex((s) => s.id === stageId) + clamp(local, 0, 1) - 0.5, 0, stages.length - 1);
  const i = Math.min(Math.floor(k), stages.length - 2), f = smoothstep(k - i, 0, 1), a = parsed[stages[i].id], b = parsed[stages[i + 1].id], out = {};
  COLORS.forEach((c) => { out[c] = a[c].clone().lerp(b[c], f); });
  NUMBERS.forEach((n) => { out[n] = lerp(a[n], b[n], f); });
  return out;
}

// Valori condivisi da tutti i materiali di una scena.
export const createLight = () => ({
  t: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, mir: { value: 1 },
  uVeil: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 0.3, -1).normalize() }, uExposure: { value: 1 },
});

export function setLight(light, day) {
  light.uVeil.value.copy(day.veil); light.uHaze.value.copy(day.haze); light.uSun.value.copy(day.sun); light.uShade.value.copy(day.shade);
  light.uExposure.value = day.exposure;
}
