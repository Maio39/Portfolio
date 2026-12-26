import * as THREE from 'three';
import { STAGES } from '../content/stages';
import { dayAt } from '../look/day';
import { create, FLIGHT } from './lake';

const renderer = () => ({ compileAsync: async () => {}, setRenderTarget() {}, getRenderTarget: () => null, setScissor() {}, setScissorTest() {}, render: vi.fn(), clear() {}, getDrawingBufferSize: (v) => v.set(1440, 810) });
const pointer = new THREE.Vector2();
const make = async (over) => { const r = renderer(), s = create({ renderer: r, small: true, reduced: false, base: '/', ...over }); await s.load(); s.resize(1440, 810); return [s, r]; };
const step = (s, p, o = {}) => s.update({ p, dt: 0.016, time: 0, pointer, reduced: false, day: dayAt('meditazione', (p - 0.4) / 0.4), breath: 0, ...o });
const rings = (s) => s.uniforms.rings.value.filter((r) => r.w > 0).length;

test('l’aereo si avvicina, gira dietro le pietre e si posa sull’acqua', async () => {
  const [s] = await make(); step(s, 0.4); const far = s.plane.object.position.distanceTo(s.camera.position);
  let behind = false; for (let p = 0.4; p <= 0.8; p += 0.004) { step(s, p); const q = s.plane.object.position; if (q.z < -1.5 && Math.abs(q.x - 1) < 0.6) behind = true; }
  step(s, 0.8); const at = s.plane.object.position; expect(behind).toBe(true); expect(far).toBeGreaterThan(8); expect(at.distanceTo(s.camera.position)).toBeLessThan(5);
  expect(at.y).toBeGreaterThan(0.03); expect(at.y).toBeLessThan(0.16); s.dispose();
});
test('il volo non torna mai indietro né salta tra una tappa e l’altra', () => { for (let p = 0; p < 1; p += 0.001) { const d = FLIGHT(p + 0.001) - FLIGHT(p); expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThan(0.01); } });
test('posandosi e toccando l’acqua nascono i cerchi, il cielo no', async () => {
  const [s] = await make(); step(s, 0.5); expect(rings(s)).toBe(0); s.tap(0, 0.9); expect(rings(s)).toBe(0); s.tap(0, -0.5); expect(rings(s)).toBe(1);
  step(s, 0.7); expect(rings(s)).toBe(2); step(s, 0.7); expect(rings(s)).toBe(2); s.dispose();
});
test('il respiro scalda la luce, e lasciando nasce un cerchio', async () => {
  const [s] = await make(); step(s, 0.6); const n = rings(s); step(s, 0.6, { breath: 0.8 }); expect(s.uniforms.uBreath.value).toBeGreaterThan(0.5); expect(rings(s)).toBe(n);
  step(s, 0.6, { breath: 0.78 }); expect(rings(s)).toBe(n + 1); step(s, 0.6, { breath: 0.7 }); expect(rings(s)).toBe(n + 1); s.dispose();
});
test('con "riduci movimento" niente cerchi e acqua ferma', async () => {
  const [s] = await make({ reduced: true }); step(s, 0.7, { reduced: true }); s.tap(0, -0.5); expect(rings(s)).toBe(0); s.dispose();
});
test('il riflesso si disegna senza acqua né fondo, poi tutto torna visibile', async () => {
  const [s, r] = await make(); step(s, 0.6); const seen = []; r.render.mockClear(); r.render.mockImplementation((scene) => { let n = 0; scene.children.forEach((c) => { n += c.visible ? 1 : 0; }); seen.push([n, s.uniforms.mir.value]); });
  s.render(r); expect(seen).toHaveLength(2); expect(seen[0][1]).toBe(-1); expect(seen[1][1]).toBe(1); expect(seen[1][0] - seen[0][0]).toBe(4); s.dispose();
});
test('uscire e tornare non ricostruisce le pietre; chiudere durante il caricamento non dà errori', async () => {
  const [s] = await make(); const n = s.scene.children.length; s.sleep(); await s.load(); expect(s.scene.children).toHaveLength(n); s.dispose();
  const c = create({ renderer: renderer(), small: true }); const l = c.load(); c.dispose(); await l;
});
test('le tappe del lago condividono una sola scena', () => expect(STAGES.filter((s) => s.scene === 'lake').map((s) => s.span)).toEqual([[0, 0.4], [0.4, 0.8], [0.8, 1]]));
test('su schermi grandi i pixel hanno un tetto', async () => { const [s] = await make({ small: false }); s.resize(1920, 1080); expect(1920 * 1080 * s.maxDpr ** 2).toBeLessThan(2.61e6); s.resize(1000, 700); expect(s.maxDpr).toBe(1.5); s.dispose(); });
test('riscaldamento: ogni oggetto una volta per il riflesso (tranne l’acqua) e una per lo schermo, poi tutto visibile', async () => {
  const [s, r] = await make(); r.render.mockClear(); let n = 0; while (!s.warm(r)) n++; expect(n).toBe(s.scene.children.length * 2); expect(r.render).toHaveBeenCalledTimes(n - 1); expect(s.scene.children.every((c) => c.visible)).toBe(true); s.dispose();
});
test('riscaldamento: il ritaglio di un pixel non resta mai acceso, o lo schermo si congelerebbe', async () => {
  const [s, r] = await make(); let cut = false, to = null, frames = 0; r.setScissorTest = (on) => { cut = on; }; r.setRenderTarget = (t) => { to = t; };
  r.render = () => { expect(cut).toBe(true); };
  for (let done = false; !done; frames++) { done = s.warm(r); expect([cut, to]).toEqual([false, null]); }
  expect(frames).toBeGreaterThan(5); s.dispose();
});
