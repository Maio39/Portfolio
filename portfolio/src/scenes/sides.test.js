import * as THREE from 'three';
import { dayAt } from '../look/day';
import { createRoute } from '../look/flight';
import * as dawn from './dawn';
import * as lake from './lake';
import { ROUTE, aim, eye, pace } from './forest/place';

// Ai cambi di luogo l'aereo esce e rientra dallo stesso lato: -1 bordo sinistro, 1 bordo destro.
const WIDE = [1440, 810], base = { small: false, reduced: true, base: '/', renderer: { initTexture() {} } };
const at = (scene, p, stage) => {
  const s = scene.create(base); s.resize(...WIDE);
  s.update({ p, dt: 0.016, time: 0, pointer: new THREE.Vector2(), reduced: true, breath: 0, day: dayAt(stage, 0.5) });
  const x = s.plane.object.position.clone().project(s.camera).x; s.dispose(); return x;
};
const route = createRoute(ROUTE), head = pace(route);
const inForest = (p) => {
  const c = new THREE.PerspectiveCamera(42, WIDE[0] / WIDE[1], 0.1, 100); eye(p, c.position); c.lookAt(aim(p, new THREE.Vector3())); c.updateMatrixWorld();
  return route.at(head(p), new THREE.Vector3()).project(c).x;
};
test('dall’alba al bosco l’aereo resta a destra', () => { const out = at(dawn, 0.95, 'alba'), into = inForest(0.03); expect(out).toBeGreaterThan(0.2); expect(Math.abs(out - into)).toBeLessThan(0.15); });
test('dal bosco al lago l’aereo resta a sinistra', () => { const out = inForest(0.97), into = at(lake, 0.02, 'progetti'); expect(out).toBeLessThan(-0.15); expect(Math.abs(out - into)).toBeLessThan(0.15); });
