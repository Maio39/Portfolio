import * as THREE from 'three';
import { focus } from '../../engine/focus';
import { FakeSheet, fakeGpu } from '../../look/fake';
import { dayAt } from '../../look/day';
import { create } from '../lake';

const renderer = () => ({ compile() {}, setRenderTarget() {}, getRenderTarget: () => null, setScissor() {}, setScissorTest() {}, render() {}, clear() {}, ...fakeGpu(), getDrawingBufferSize: (v) => v.set(1440, 810) });
const pointer = new THREE.Vector2();
let s;
const step = (p, o = {}) => s.update({ p, dt: 0.05, time: 0, pointer, reduced: false, day: dayAt('progetti', 0.5), breath: 0, ...o });
const make = async (w = 1440, h = 810, reduced = false) => { s = create({ renderer: renderer(), small: true, reduced, base: '/' }); await s.load(); s.resize(w, h); };
const seen = (i) => { const c = s.prints.sheets[i], v = new THREE.Vector3(0, -c.h / 2, 0).applyMatrix4(c.swing.matrixWorld); return { d: v.distanceTo(s.camera.position), at: v.clone().project(s.camera) }; };

beforeEach(() => { focus.set(null); vi.stubGlobal('fetch', async () => ({ ok: true, blob: async () => ({}) })); vi.stubGlobal('createImageBitmap', async () => ({ width: 16, height: 10, close() {} })); vi.stubGlobal('OffscreenCanvas', FakeSheet); });
afterEach(() => { s.dispose(); vi.unstubAllGlobals(); focus.set(null); });

test('Lollo sta in primo piano, Casa del Pane più lontano', async () => {
  await make(); step(0.1); const a = seen(0), b = seen(1); expect(a.d).toBeLessThan(b.d - 0.5); expect(a.at.x).toBeGreaterThan(-0.1); expect(a.at.x).toBeLessThan(0.6); expect(Math.abs(a.at.y)).toBeLessThan(0.6);
});
test('sul telefono ogni stampa, al suo turno, sta tutta nello schermo', async () => {
  await make(390, 844);
  [[0, 0.09], [1, 0.3]].forEach(([i, p]) => { step(p); const c = s.prints.sheets[i]; [-1, 1].forEach((k) => { const v = new THREE.Vector3(k * c.w / 2, -c.h / 2, 0).applyMatrix4(c.swing.matrixWorld).project(s.camera); expect(Math.abs(v.x)).toBeLessThan(1.08); }); });
});
test('toccare una stampa avvicina la telecamera e la fa oscillare; ritoccarla allontana', async () => {
  await make(); step(0.1); const far = seen(0); s.tap(far.at.x, far.at.y); expect(focus.value).toBe(0); expect(s.prints.sheets[0].speed).not.toBe(0);
  for (let i = 0; i < 60; i++) step(0.1); const near = seen(0); expect(near.d).toBeLessThan(far.d - 0.8); expect(Math.abs(near.at.x)).toBeLessThan(0.7);
  s.tap(near.at.x, near.at.y); expect(focus.value).toBeNull(); for (let i = 0; i < 80; i++) step(0.1); expect(seen(0).d).toBeCloseTo(far.d, 1);
});
test('scorrendo via la stampa si lascia da sola', async () => { await make(); step(0.1); focus.set(0); step(0.1); step(0.15); expect(focus.value).toBeNull(); });
test('arrivati alla meditazione le stampe non ci sono più e l’inquadratura è quella di prima', async () => {
  await make(); step(0.44); expect(s.prints.objects.every((o) => !o.visible)).toBe(true); expect(s.camera.rotation.y).toBe(0); expect(Math.abs(s.camera.position.x)).toBeLessThan(0.3);
});
test('tra i progetti e la meditazione la telecamera non fa salti', async () => {
  await make(); step(0); const q = s.camera.position.clone(); let most = 0; for (let p = 0.002; p < 0.5; p += 0.002) { step(p); most = Math.max(most, q.distanceTo(s.camera.position)); q.copy(s.camera.position); } expect(most).toBeLessThan(0.6);
});
test('con "riduci movimento" le stampe stanno ferme', async () => { await make(1440, 810, true); s.prints.push(0, -1); step(0.1, { time: 3, reduced: true }); expect(s.prints.sheets[0].angle).toBe(0); });
test('se una foto non arriva resta la carta bianca', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 })); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); await make(); step(0.1); expect(s.prints.sheets[0].own.shown.value).toBe(0); expect(warn).toHaveBeenCalled(); warn.mockRestore();
});
