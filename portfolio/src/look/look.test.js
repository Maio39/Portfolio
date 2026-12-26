import { readdirSync, readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { STAGES } from '../content/stages';
import { createLight, dayAt, setLight } from './day';
import { createRoute, minWidth, scaleAt } from './flight';
import { ownLook } from './guard';
import { createPlane } from './plane';
import { createThread } from './thread';

const ids = STAGES.map((s) => s.id), noMondo = STAGES.filter((s) => s.id !== 'mondo');
const gap = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
const AIR = 'vec3 air(vec3 c, vec3 w, float z){ return c; }';
const points = [[-1, 0.5, 0], [0, 0.8, -3], [1, 0.4, -7], [0, 0.6, -14]];
const make = () => { const light = createLight(), route = createRoute(points), camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 100); camera.position.set(0, 1, 4); camera.updateMatrixWorld(); return { light, route, camera, thread: createThread({ route, near: 4, airGLSL: AIR, uniforms: light }), plane: createPlane({ route, near: 4, airGLSL: AIR, uniforms: light }) }; };
const tip = (thread) => { const a = thread.object.geometry.attributes.position, n = a.count; return new THREE.Vector3().fromBufferAttribute(a, n - 2).add(new THREE.Vector3().fromBufferAttribute(a, n - 1)).multiplyScalar(0.5); };

test('più lontano, sempre più piccolo', () => {
  for (let d = 1; d < 80; d++) expect(scaleAt(d + 1, 3) / (d + 1)).toBeLessThan(scaleAt(d, 3) / d);
  expect(scaleAt(3, 3)).toBe(1);
});
test('il filo non scende mai sotto lo spessore visibile', () => expect(minWidth(10, 40, 800)).toBeCloseTo((0.6 * 20 * Math.tan(Math.PI / 9)) / 800, 6));
test.each([['con mondo', STAGES], ['senza mondo', noMondo]])('nessun salto di luce tra tappe vicine, %s', (_, stages) => {
  stages.slice(1).forEach((b, i) => {
    const end = dayAt(stages[i].id, 1, stages), start = dayAt(b.id, 0, stages);
    ['veil', 'haze', 'sun', 'shade'].forEach((k) => expect(gap(end[k], start[k]), `${b.id} ${k}`).toBeLessThan(0.001));
    expect(end.exposure).toBeCloseTo(start.exposure); expect(end.sunElevation).toBeCloseTo(start.sunElevation);
  });
});
test('dentro una tappa la luce cambia piano', () => ids.forEach((id) => { for (let k = 0; k < 20; k++) expect(gap(dayAt(id, k / 20).veil, dayAt(id, (k + 1) / 20).veil), id).toBeLessThan(0.12); }));
test('il sole sale fino a mezzogiorno e poi scende', () => {
  const h = ids.map((id) => dayAt(id, 0.5).sunElevation), top = h.indexOf(Math.max(...h));
  expect(ids[top]).toBe('sentiero');
  h.forEach((x, i) => { if (i) (i <= top ? expect(x).toBeGreaterThan(h[i - 1]) : expect(x).toBeLessThan(h[i - 1])); });
});
test('la luce della tappa arriva ai materiali', () => { const l = createLight(); setLight(l, dayAt('contatti', 0.5)); expect(gap(l.uVeil.value, new THREE.Color('#1B2233'))).toBeLessThan(0.001); });
test('la testa del filo è sempre attaccata alla coda dell’aereo', () => {
  const s = make();
  for (const [head, time, reduced] of [[0.1, 0, false], [0.5, 3.3, false], [0.99, 7, false], [1, 9, false], [0.6, 5, true]]) {
    const f = { head, time, dt: 0.016, reduced, camera: s.camera, height: 800 };
    s.thread.update(f); s.plane.update(f);
    expect(tip(s.thread).distanceTo(s.plane.tail()), `testa ${head}`).toBeLessThan(1e-4);
  }
});
test('a fine percorso l’aereo resta dritto, non si impenna', () => {
  const s = make(); for (let i = 0; i < 200; i++) s.plane.update({ head: 1, time: 1, dt: 0.1, reduced: false, camera: s.camera, height: 800 });
  expect(Math.abs(new THREE.Vector3(0, 0, 1).applyQuaternion(s.plane.object.quaternion).y)).toBeLessThan(0.5);
});
test('con "riduci movimento" filo e aereo non ondeggiano', () => {
  const s = make(), f = { head: 0.6, dt: 0.016, reduced: true, camera: s.camera, height: 800 };
  s.plane.update({ ...f, time: 1 }); const a = s.plane.tail().clone(); s.plane.update({ ...f, time: 4 });
  expect(a.distanceTo(s.plane.tail())).toBe(0);
});
test('il controllo riconosce le scene con un aspetto proprio', () => {
  ['new THREE.CatmullRomCurve3(x)', 'Math.pow(5 / d, 0.85)', "color = '#B3120E'", 'fract(sin(dot(p, q)))', 'vec3 tone(vec3 c){'].forEach((s) => expect(ownLook(s), s).not.toEqual([]));
  expect(ownLook("import { createThread } from '../look/thread';")).toEqual([]);
});
test('nessuna scena ha un aspetto proprio', () => {
  if (existsSync('src/scenes')) readdirSync('src/scenes', { recursive: true }).filter((f) => f.endsWith('.js') && !f.includes('.test.')).forEach((f) => expect(ownLook(readFileSync(`src/scenes/${f}`, 'utf8')), f).toEqual([]));
});
