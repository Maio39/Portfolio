import * as THREE from 'three';
import { focus } from '../../engine/focus';
import { dayAt } from '../../look/day';
import { create } from '../lake';
import { STAMPS } from './stamps';

const renderer = () => ({ compileAsync: async () => {}, setRenderTarget() {}, getRenderTarget: () => null, setScissor() {}, setScissorTest() {}, render() {}, clear() {}, initTexture() {}, getDrawingBufferSize: (v) => v.set(1440, 810) });
const pointer = new THREE.Vector2();
let s;
const step = (p, o = {}) => s.update({ p, dt: 0.05, time: 0, pointer, reduced: false, day: dayAt('contatti', (p - 0.8) / 0.2), breath: 0, ...o });
const make = async (w = 1440, h = 810) => { s = create({ renderer: renderer(), small: true, base: '/' }); await s.load(); s.resize(w, h); };
const seen = (i) => { const v = new THREE.Vector3(STAMPS[i].at[0] * 0.31, STAMPS[i].at[1] * 0.2175, 0).applyMatrix4(s.night.book.matrixWorld); return { d: v.distanceTo(s.camera.position), at: v.clone().project(s.camera) }; };
const lamp = () => s.uniforms.uLamp.value;

beforeEach(() => { focus.set(null); vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 })); });
afterEach(() => { s.dispose(); vi.unstubAllGlobals(); vi.restoreAllMocks(); focus.set(null); });

test('la lanterna si accende solo di notte: la meditazione resta com’era', async () => {
  await make(); step(0.8); expect(lamp().w).toBe(0); expect(s.night.objects.some((o) => o.visible)).toBe(false); expect(s.camera.rotation.y).toBe(0);
  step(0.9); expect(lamp().w).toBeGreaterThan(0.9); expect(s.night.objects.every((o) => o.visible)).toBe(true);
});
test('lanterna e passaporto poggiano sulla pietra', async () => { await make(); [s.night.lantern.position.y, s.night.book.position.y - Math.sin(0.95) * 0.2175].forEach((y) => { expect(y).toBeGreaterThan(0.15); expect(y).toBeLessThan(0.32); }); });
test('l’aereo riparte dall’acqua, sempre più lontano e più piccolo, senza salti', async () => {
  await make(); step(0.83); const q = s.plane.object.position.clone(); expect(q.y).toBeLessThan(0.16); step(0.9); let far = 0, size = 9, most = 0; q.copy(s.plane.object.position);
  for (let p = 0.9; p <= 1; p += 0.002) { step(p); const o = s.plane.object, d = o.position.distanceTo(s.camera.position); expect(d).toBeGreaterThan(far - 0.03); expect(o.scale.x).toBeLessThanOrEqual(size + 1e-3); far = d; size = o.scale.x; most = Math.max(most, q.distanceTo(o.position)); q.copy(o.position); }
  expect(most).toBeLessThan(0.6); expect(q.y).toBeGreaterThan(2); const at = q.clone().project(s.camera); expect(Math.abs(at.x)).toBeLessThan(1); expect(at.y).toBeLessThan(1);
});
test.each([[1440, 810], [390, 844]])('a %i×%i il volo non torna mai indietro, nemmeno sullo schermo', async (w, h) => {
  await make(w, h); const v = new THREE.Vector3(); let x = 9, y = -9;
  for (let p = 0.9; p <= 1; p += 0.004) { step(p, { reduced: true }); v.copy(s.plane.object.position).project(s.camera); expect(v.x).toBeLessThan(x + 0.004); expect(v.y).toBeGreaterThan(y - 0.004); x = v.x; y = v.y; } expect(Math.abs(x)).toBeLessThan(0.6);
});
test.each([[1440, 810, -0.1, 0.98], [390, 844, -1, 1]])('a %i×%i i tre timbri si vedono tutti', async (w, h, from, to) => { await make(w, h); step(0.93); STAMPS.forEach((_, i) => { const { at } = seen(i); expect(at.x).toBeGreaterThan(from); expect(at.x).toBeLessThan(to); expect(Math.abs(at.y)).toBeLessThan(0.9); }); });
test('toccare un timbro lo avvicina, ritoccarlo allontana; scorrendo si lascia', async () => {
  await make(); step(0.93); const far = seen(2); s.tap(far.at.x, far.at.y); expect(focus.value).toBe('ccna'); for (let i = 0; i < 60; i++) step(0.93, { dt: 0.1 });
  const near = seen(2); expect(near.d).toBeLessThan(far.d - 0.8); s.tap(near.at.x, near.at.y); expect(focus.value).toBeNull(); focus.set('deep'); step(0.97); expect(focus.value).toBeNull();
});
test('tra la meditazione e la notte la telecamera non fa salti', async () => { await make(); step(0.78); const q = s.camera.position.clone(); let most = 0; for (let p = 0.78; p < 1; p += 0.002) { step(p); most = Math.max(most, q.distanceTo(s.camera.position)); q.copy(s.camera.position); } expect(most).toBeLessThan(0.3); });
