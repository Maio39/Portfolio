import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { STAGES } from '../content/stages';
import { dayAt } from '../look/day';
import { FakeSheet, fakeGpu } from '../look/fake';
import { create, FILES } from './dawn';

const dir = 'public/scenes/dawn/', size = (names) => names.reduce((n, f) => n + statSync(dir + f).size, 0), day = dayAt('alba', 0.5, STAGES);
let asked;
const renderer = () => ({ compile() {}, ...fakeGpu(), setRenderTarget() {}, getRenderTarget: () => null, render: vi.fn(), getDrawingBufferSize: (v) => v.set(1440, 810), getPixelRatio: () => 1 });
const ctx = (over) => ({ renderer: renderer(), small: false, reduced: false, base: '/Portfolio/', ...over });
beforeEach(() => {
  asked = [];
  vi.stubGlobal('fetch', async (u) => { asked.push(u); const b = readFileSync(dir + u.split('/').pop()); return { ok: true, blob: async () => b, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; });
  vi.stubGlobal('createImageBitmap', async () => ({ width: 2, height: 2, close() {} })); vi.stubGlobal('OffscreenCanvas', FakeSheet);
});
afterEach(() => vi.unstubAllGlobals());

test('peso entro i limiti: computer sotto 2 MB, telefono sotto 0,9 MB', () => {
  expect(size(Object.values(FILES(false)))).toBeLessThan(2e6); expect(size(Object.values(FILES(true)))).toBeLessThan(0.9e6);
  const stills = readdirSync(dir).filter((f) => f.startsWith('still')); expect(stills).toHaveLength(2); stills.forEach((f) => expect(size([f]), f).toBeLessThan(250e3));
});
test('il telefono scarica solo la versione leggera', async () => {
  const s = create(ctx({ small: true })); await s.load(); expect(asked.join()).toContain('photo-2k'); expect(asked.join()).not.toContain('4k'); s.dispose();
  asked = []; const b = create(ctx()); await b.load(); expect(asked.join()).toContain('photo-4k'); b.dispose();
});
test('un file mancante fa fallire il caricamento, così resta l’immagine ferma', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 })); const s = create(ctx()); await expect(s.load()).rejects.toThrow(/404/); s.dispose(); await new Promise((r) => { setTimeout(r); });
});
test('l’aereo si allontana: alla fine è largo meno del 40% di come parte', async () => {
  const s = create(ctx()); await s.load(); s.resize(1440, 810);
  const wide = (p) => { s.update({ p, dt: 1, time: 0, pointer: new THREE.Vector2(), reduced: true, day }); return s.plane.object.scale.x / s.plane.object.position.distanceTo(s.camera.position); };
  expect(wide(1) / wide(0)).toBeLessThan(0.4); s.dispose();
});
test('ogni file registrato esiste davvero', async () => {
  const { SCENES } = await vi.importActual('../scenes'); expect(SCENES.dawn).toBeTruthy();
  Object.values(SCENES).flatMap(({ still }) => (still.wide ? [still] : Object.values(still))).forEach((still) => [still.wide, still.tall].forEach((u) => expect(existsSync(`public/${u.slice(import.meta.env.BASE_URL.length)}`), u).toBe(true)));
});
test('tornando all’alba il computer non ricarica nulla, il telefono solo le immagini', async () => {
  for (const [small, again] of [[false, 0], [true, 3]]) {
    const s = create(ctx({ small })); await s.load(); const built = s.relief; s.sleep(); asked = []; await s.load();
    expect(asked, String(small)).toHaveLength(again); expect(s.relief).toBe(built); s.dispose();
  }
});
