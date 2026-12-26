import { readdirSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { STAGES } from '../content/stages';
import { createRoute } from '../look/flight';
import { create, FILES } from './forest';
import { ROUTE, eye, pace, plant } from './forest/place';

const dir = 'public/scenes/forest/', size = (names) => names.reduce((n, f) => n + statSync(dir + f).size, 0), pointer = new THREE.Vector2();
let asked;
const renderer = () => ({
  shadowMap: { enabled: false, type: THREE.PCFShadowMap, autoUpdate: true }, compile() {}, compileAsync: async () => {}, initTexture() {}, getContext: () => new Proxy({}, { get: () => () => {} }), state: { bindTexture() {}, unbindTexture() {} }, properties: { get: () => ({}) }, setRenderTarget() {}, getRenderTarget: () => null,
  render: vi.fn(), getSize: (v) => v.set(1440, 810), getDrawingBufferSize: (v) => v.set(1440, 810),
});
const make = async (over) => { const r = renderer(), s = create({ renderer: r, small: true, reduced: false, base: '/Portfolio/', ...over }); await s.load(); s.resize(1440, 810); return [s, r]; };
const step = (s, p, o) => s.update({ p, dt: 0.016, time: 1, pointer, ...o });
beforeEach(() => {
  asked = [];
  vi.stubGlobal('fetch', async (u) => { asked.push(u); return new Response(readFileSync(dir + u.split('scenes/forest/')[1])); });
  vi.stubGlobal('createImageBitmap', async (_, x, y, w = 16, h = 16) => ({ width: w, height: h, close() {} }));
  vi.stubGlobal('OffscreenCanvas', class { getContext() { return { drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(128) }) }; } });
});
afterEach(() => vi.unstubAllGlobals());

test('nessun video; peso sotto 9,5 MB sul computer e 2,6 MB sul telefono', () => {
  const all = readdirSync(dir, { recursive: true }).filter((f) => /\./.test(f));
  expect(all.filter((f) => /\.(mp4|webm|mov|m4v)$/i.test(f))).toEqual([]);
  expect(size(FILES(false))).toBeLessThan(9.5e6); expect(size(FILES(true))).toBeLessThan(2.6e6);
  ['wide', 'tall'].forEach((k) => expect(size([`still-${k}.webp`]), k).toBeLessThan(250e3));
  expect(all.sort()).toEqual([...new Set([...FILES(true), ...FILES(false), 'still-wide.webp', 'still-tall.webp'])].sort());   // niente avanzi
});
test('il volo passa libero tra i tronchi e sempre in avanti', () => {
  const route = createRoute(ROUTE), P = Array.from({ length: 401 }, (_, i) => route.at(i / 400, new THREE.Vector3()).clone());
  plant().forEach((t) => expect(Math.min(...P.map((q) => Math.hypot(q.x - t.x, -q.z - t.d))) - t.r, `${t.x} ${t.d}`).toBeGreaterThan(0.17));
  P.slice(1).forEach((q, i) => expect(q.z).toBeLessThan(P[i].z));
});
test('scorrendo l’aereo si allontana sempre e non torna indietro', () => {
  const route = createRoute(ROUTE), head = pace(route), c = new THREE.Vector3(), q = new THREE.Vector3(); let far = 0, k = 0;
  for (let p = 0; p <= 1; p += 0.005) { route.at(head(p), q); const d = q.distanceTo(eye(p, c)); expect(d).toBeGreaterThan(far - 0.01); expect(head(p)).toBeGreaterThanOrEqual(k); far = d; k = head(p); }
  expect(far).toBeGreaterThan(7);
});
test('un file mancante fa fallire il caricamento, così resta l’immagine ferma', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 404 })); const s = create({ renderer: renderer(), small: false, base: '/' }); await expect(s.load()).rejects.toThrow(/404/); s.dispose();
});
test('il telefono scarica solo la versione leggera; uscire e tornare non scarica nulla', async () => {
  const [s] = await make(); expect(asked).toHaveLength(FILES(true).length); expect(asked.join()).not.toContain('large'); s.sleep(); asked = []; await s.load(); expect(asked).toEqual([]); s.dispose();
}, 20000);
test('un tocco alza la folata, spaventa gli uccelli e si spegne da sola', async () => {
  const [s] = await make(); step(s, 0.3); expect(s.life.gust).toBe(0); s.tap(0.2, -0.4); step(s, 0.3); expect(s.life.gust).toBeGreaterThan(0.9); expect(s.life.birds).toBeGreaterThan(4);
  for (let i = 0; i < 300; i++) step(s, 0.3); expect(s.life.gust).toBe(0); s.dispose();
}, 20000);
test('con "riduci movimento" niente vento né uccelli, e l’immagine si completa e poi resta ferma', async () => {
  const [s, r] = await make({ reduced: true }); s.tap(0, 0); step(s, 0.5); expect(s.life.gust).toBe(0); expect(s.life.birds).toBe(0);
  let n = 0; while (s.busy && n < 99) { step(s, 0.5); s.render(r); n++; } expect(n).toBeGreaterThan(10); expect(n).toBeLessThan(60); s.dispose();
}, 20000);
test('la preparazione finisce, e le ombre accese per il bosco non restano accese per le altre scene', async () => {
  const [s, r] = await make(), before = { ...r.shadowMap }; let n = 0; s.scene.traverse((o) => { if (o.isDirectionalLight) o.shadow.map = new THREE.WebGLRenderTarget(1, 1); });
  while (!s.warm(r) && n < 2000) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(2000); step(s, 0.5); s.render(r); expect(r.shadowMap).toMatchObject(before); s.dispose();
}, 20000);
test('il bosco occupa da solo la sua tappa', () => expect(STAGES.filter((s) => s.scene === 'forest').map((s) => [s.id, ...s.span])).toEqual([['bosco', 0, 1]]));
