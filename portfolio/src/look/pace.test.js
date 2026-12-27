import * as THREE from 'three';
import { compileCalm, createPause, moving, setDrawing, slot, stir } from './pace';

test('mentre si scorre le fette di lavoro si assottigliano', () => { const still = slot(); stir(); const waiting = slot(); setDrawing(true); expect(slot()).toBeLessThan(6); expect(slot()).toBeLessThan(waiting); expect(waiting).toBeLessThan(still); setDrawing(false); });
test('una fetta per fotogramma: finita la fetta si aspetta il fotogramma dopo', async () => {
  await new Promise((r) => { setTimeout(r, 200); });   // la prova prima ha scorso
  let frames = 0; vi.stubGlobal('requestAnimationFrame', (f) => { frames++; return setTimeout(f, 1); }); const pause = createPause(), busy = () => { const t = performance.now(); while (performance.now() - t < 12); };
  await pause(); await pause(); expect(frames).toBe(1); for (let i = 0; i < 5; i++) { busy(); await pause(); } expect(frames).toBe(6); vi.unstubAllGlobals();
});
test('chi viene chiuso durante il lavoro si ferma', async () => { await expect(createPause(() => { throw new Error('chiuso'); })()).rejects.toThrow('chiuso'); });
test('ogni materiale si compila una volta e si chiede se è pronto senza raffiche', async () => {
  const scene = new THREE.Scene(), m = new THREE.MeshBasicMaterial(), g = new THREE.BufferGeometry(); scene.add(new THREE.Mesh(g, m), new THREE.Mesh(g, m), new THREE.Points(g, new THREE.PointsMaterial()));
  let asked = 0; const p = { isReady: () => ++asked > 2, getUniforms: vi.fn(), getAttributes() {} }, r = { compile: vi.fn((o) => new Set([o.material])), getRenderTarget: () => null, setRenderTarget() {}, properties: { get: () => ({ currentProgram: p }) } };
  await compileCalm(r, scene, new THREE.Camera()); expect(r.compile).toHaveBeenCalledTimes(2); expect(asked).toBe(3); expect(p.getUniforms).toHaveBeenCalledTimes(1);
});
test('mentre si scorre non si prepara niente; appena ci si ferma si riprende', async () => {
  let done = false; const pause = createPause(), go = setInterval(stir, 10); stir(); pause().then(() => { done = true; });
  await new Promise((r) => { setTimeout(r, 500); }); expect(done).toBe(false); expect(moving()).toBe(true);
  clearInterval(go); await new Promise((r) => { setTimeout(r, 450); }); expect(done).toBe(true); expect(moving()).toBe(false);
});
test('chi scorre senza mai fermarsi non resta senza scene per sempre', () => {
  let now = 1e6; const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
  stir(); for (let i = 0; i < 70; i++) { now += 100; stir(); } expect(moving()).toBe(true); for (let i = 0; i < 20; i++) { now += 100; stir(); } expect(moving()).toBe(false);
  now += 1000; stir(); expect(moving()).toBe(true); now += 1000; clock.mockRestore();
});
