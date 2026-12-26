import * as THREE from 'three';
import { cairns } from '../engine/cairns';
import { dayAt } from '../look/day';
import { createRoute, scaleAt } from '../look/flight';
import { create } from './ridge';
import { CAIRNS, ROUTE, WORK, cairnProgress, eye, ground, look, pace, walk } from './ridge/place';

const wide = { at: 0.4, half: Math.tan(THREE.MathUtils.degToRad(19)) * 1.78, pitch: -0.12 };
const camera = (p, o = wide) => { const c = new THREE.PerspectiveCamera(38, 1.78, 0.1, 200); eye(p, c.position); const a = look(p, c.position, o); c.rotation.set(a.y, a.x, 0, 'YXZ'); c.updateMatrixWorld(); return c; };
const spot = (i) => new THREE.Vector3(CAIRNS[i].x, ground(CAIRNS[i].x, CAIRNS[i].d) + 0.5, -CAIRNS[i].d);

test('tre pile, una per tappa del percorso, in ordine lungo il cammino', () => {
  expect(CAIRNS).toHaveLength(3); [1, 2].forEach((i) => { expect(CAIRNS[i].d).toBeGreaterThan(CAIRNS[i - 1].d + 6); expect(cairnProgress(i)).toBeGreaterThan(cairnProgress(i - 1)); }); expect(cairnProgress(2)).toBeLessThan(WORK);
});
test('quando si legge una tappa la sua pila è vicina e sta dove deve', () => [0, 1, 2].forEach((i) => {
  const c = camera(cairnProgress(i)), v = spot(i), d = v.distanceTo(c.position); expect(d).toBeGreaterThan(2.4); expect(d).toBeLessThan(4); v.project(c); expect(v.x).toBeCloseTo(0.4, 1); expect(Math.abs(v.y)).toBeLessThan(0.55);
}));
test('si cammina sempre in avanti, più piano davanti alle pile, senza scatti', () => {
  let was = walk(0); for (let p = 0.005; p <= 1; p += 0.005) { const d = walk(p); expect(d).toBeGreaterThan(was); expect(d - was).toBeLessThan(0.45); was = d; }
  const v = (p) => walk(p + 0.004) - walk(p - 0.004); expect(v(cairnProgress(1))).toBeLessThan(v(WORK / 3) * 0.2);
});
test('la telecamera non fa salti e resta sopra il terreno', () => {
  let was = camera(0); for (let p = 0.004; p <= 1; p += 0.004) { const c = camera(p); expect(was.quaternion.angleTo(c.quaternion)).toBeLessThan(0.06); expect(c.position.y - ground(c.position.x, -c.position.z)).toBeGreaterThan(1); was = c; }
});
test('l’aereo va sempre avanti e rimpicciolisce sempre', () => {
  const route = createRoute(ROUTE, 1400), head = pace(route), q = new THREE.Vector3(), e = new THREE.Vector3(); let k = 0, size = 9;
  for (let p = 0.01; p <= 1; p += 0.01) { const h = head(p); expect(h).toBeGreaterThan(k); k = h; route.at(h, q); eye(p, e); const d = q.distanceTo(e), s = scaleAt(d, 3.3) / d; expect(s).toBeLessThan(size * 1.012); size = s; }
});
test('il filo non torna mai indietro e gira dietro a ogni pila', () => {
  for (let i = 1; i < ROUTE.length; i++) expect(ROUTE[i][2]).toBeLessThan(ROUTE[i - 1][2]);
  CAIRNS.forEach((c) => { const far = ROUTE.filter(([x, , z]) => -z > c.d + 0.3 && -z < c.d + 1.8 && Math.abs(x - c.x) < 0.7); expect(far.length).toBeGreaterThan(0); ROUTE.forEach(([x, y, z]) => { if (y < ground(c.x, c.d) + 1.3) expect(Math.hypot(x - c.x, -z - c.d)).toBeGreaterThan(0.5); }); });
});
test('entra ed esce da sinistra, come nei luoghi vicini', () => {
  const route = createRoute(ROUTE, 1400), head = pace(route), v = new THREE.Vector3(); route.at(head(0), v).project(camera(0)); expect(v.x).toBeLessThan(-0.2); route.at(head(1), v).project(camera(1)); expect(v.x).toBeLessThan(0.1);
});
test('il filo non entra mai nella roccia', () => ROUTE.forEach(([x, y, z]) => expect(y - ground(x, -z)).toBeGreaterThan(0.25)));

// ---- la scena intera
const renderer = () => ({ compileAsync: async () => {}, setRenderTarget() {}, getRenderTarget: () => null, setScissor() {}, setScissorTest() {}, render() {}, clear() {}, getDrawingBufferSize: (v) => v.set(1440, 810) });
describe('sassi', () => {
  let s; const pointer = new THREE.Vector2(), step = (p, time, o = {}) => s.update({ p, dt: 0.016, time, pointer, reduced: false, day: dayAt('sentiero', 0.5), ...o });
  beforeAll(async () => { s = create({ renderer: renderer(), small: true, reduced: false }); await s.load(); s.resize(1440, 810); }, 30000);
  beforeEach(() => cairns.clear()); afterAll(() => { cairns.clear(); s.dispose(); });
  const seen = (i) => { step(cairnProgress(i), 0); return new THREE.Vector3(CAIRNS[i].x, ground(CAIRNS[i].x, CAIRNS[i].d) + 0.4, -CAIRNS[i].d).project(s.camera); };

  test('toccare una pila le aggiunge un sasso, che cade e si ferma in cima', () => {
    [0, 1, 2].forEach((i) => { const v = seen(i); s.tap(v.x, v.y); expect(cairns.value[i]).toBe(1); });
    const stone = s.heaps[2].objects[0]; step(cairnProgress(2), 1); const high = stone.position.y; expect(stone.visible).toBe(true); step(cairnProgress(2), 1.2); expect(stone.position.y).toBeLessThan(high); step(cairnProgress(2), 4); const end = stone.position.y; step(cairnProgress(2), 6); expect(stone.position.y).toBeCloseTo(end, 5); expect(high - end).toBeGreaterThan(0.3);
  });
  test('toccare il cielo o il sentiero non fa nulla; una pila piena non cresce', () => {
    const v = seen(0); s.tap(-0.8, 0.8); s.tap(-0.3, -0.7); expect(cairns.value).toEqual([0, 0, 0]); for (let i = 0; i < 6; i++) s.tap(v.x, v.y); expect(cairns.value).toEqual([3, 0, 0]);
  });
  test('sul telefono ogni pila sta in mezzo allo schermo', () => { s.resize(390, 844); [0, 1, 2].forEach((i) => { const v = seen(i); expect(Math.abs(v.x)).toBeLessThan(0.3); expect(v.y).toBeGreaterThan(-0.25); expect(v.y).toBeLessThan(0.45); }); s.resize(1440, 810); });
});
