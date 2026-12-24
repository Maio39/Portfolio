// Cinque luoghi segnaposto, uno per scena: servono solo a provare il regista.
// ?guasto=lake prova una scena che non si carica; ?lenta prova una rete lenta.
import * as THREE from 'three';
import { createLight, setLight } from '../src/look/day';
import { createRoute } from '../src/look/flight';
import { createPlane } from '../src/look/plane';
import { createThread } from '../src/look/thread';
import { AIR, createMatte, createSky } from './parts';

const ask = new URLSearchParams(window.location.search), delay = ask.has('lenta') ? 2500 : 350;
const SHAPES = {
  dawn: () => new THREE.CylinderGeometry(0.1, 0.13, 16, 20), forest: () => new THREE.CylinderGeometry(0.24, 0.3, 16, 20),
  ridge: () => new THREE.ConeGeometry(2.2, 3.4, 5), lake: () => new THREE.SphereGeometry(0.6, 32, 20), earth: () => new THREE.TorusGeometry(0.9, 0.2, 20, 60),
};

const create = (name) => ({ renderer }) => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 90), light = createLight(), matte = createMatte(light), shape = SHAPES[name]();
  const seed = name.length * 7.3, rnd = (i) => { const x = Math.sin(i * 12.9 + seed) * 43758.5; return x - Math.floor(x); };
  scene.add(createSky(light));
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(shape, matte), s = 0.7 + rnd(i) * 0.6; m.position.set((rnd(i + 40) < 0.5 ? -1 : 1) * (1.3 + rnd(i + 80) * 6), name === 'ridge' ? -0.6 : name === 'lake' ? 0 : 1, 1 - i * 1.05); m.scale.setScalar(s); scene.add(m); }
  const route = createRoute([[1.8, 0.3, 3], [0.6, 0.7, 1.2], [-0.8, 0.9, -1.5], [0.7, 1, -4.5], [-0.9, 1.1, -8], [0.8, 1.3, -12], [0, 1.6, -18]]);
  const look = { route, near: 4, airGLSL: AIR, uniforms: light }, thread = createThread(look), plane = createPlane(look);
  scene.add(thread.object, plane.object);
  let h = 1;
  return {
    async load() { await new Promise((r) => { setTimeout(r, delay); }); if (ask.get('guasto') === name) throw new Error('guasto di prova'); if (!ask.has('fredda')) await renderer.compileAsync(scene, camera); },
    resize(w, height) { h = height; camera.aspect = w / height; camera.fov = w < height ? 56 : 38; camera.updateProjectionMatrix(); },
    update({ p, dt, time, pointer, reduced: calm, day }) {
      camera.position.set(pointer.x * 0.12, 1.05 + pointer.y * 0.06, 4 - p * 6); camera.lookAt(0, 0.95, -8 - p * 6); camera.updateMatrixWorld();
      setLight(light, day); const e = THREE.MathUtils.degToRad(day.sunElevation); light.uSunDir.value.set(0.25, Math.sin(Math.abs(e)) + 0.08, -Math.cos(e)).normalize();
      light.t.value = time; const f = { head: 0.2 + p * 0.55, time, dt, reduced: calm, camera, height: h }; thread.update(f); plane.update(f);
    },
    render(renderer) { renderer.getDrawingBufferSize(light.res.value); renderer.render(scene, camera); },
    dispose() { thread.dispose(); plane.dispose(); shape.dispose(); scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
};
export const LAB_SCENES = Object.fromEntries(Object.keys(SHAPES).map((n) => [n, { still: undefined, open: async () => ({ create: create(n) }) }]));
