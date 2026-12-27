import { FakeSheet, fakeGpu } from './fake';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });
const stub = () => { vi.stubGlobal('createImageBitmap', async () => ({ width: 2048, height: 2048, close() {} })); vi.stubGlobal('OffscreenCanvas', FakeSheet); vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, blob: async () => ({}) }))); };
class Staff { static jobs = []; postMessage(m) { Staff.jobs.push(m); setTimeout(() => this.onmessage({ data: { id: m.id, ...Staff.answer } })); } }

test('le foto si aprono nel processo a parte, non nella pagina', async () => {
  stub(); vi.stubGlobal('Worker', Staff); Staff.answer = { out: { data: new Uint8Array(16), width: 2, height: 2 } }; const { pixels } = await import('./pixels');
  expect((await pixels('/a.jpg', { flip: true })).width).toBe(2); expect(Staff.jobs.at(-1).how).toEqual({ flip: true }); expect(fetch).not.toHaveBeenCalled();
});
test('un file mancante è un errore; se il processo non riesce ci pensa la pagina', async () => {
  stub(); vi.stubGlobal('Worker', Staff); const { pixels } = await import('./pixels');
  Staff.answer = { missing: 'a: 404' }; await expect(pixels('/a')).rejects.toThrow(/404/);
  Staff.answer = {}; expect((await pixels('/a')).width).toBe(2048); expect(fetch).toHaveBeenCalledTimes(1);
});
test('una foto grande arriva a pezzi piccoli e si copia una volta sola, senza miniature vuote', async () => {
  stub(); vi.stubGlobal('Worker', undefined); const { photo, upload } = await import('./pixels'), log = [], piece = [], first = [];
  const gl = { bufferSubData: (...a) => { log.push('pezzo'); piece.push(a); }, texSubImage2D: (...a) => log.push(['copia', a]), generateMipmap: () => log.push('miniature'), createBuffer: () => ({}), deleteBuffer() {}, bindBuffer() {}, bufferData() {}, pixelStorei() {} };
  for (const how of [{}, { mono: true }]) {
    log.length = piece.length = first.length = 0; const t = await photo('/a', how).userData.here, gpu = fakeGpu();
    for (const it = upload({ ...gpu, getContext: () => gl, initTexture: (x) => { first.push(x.generateMipmaps, x.isVideoTexture); gpu.initTexture(x); } }, t); !it.next().done;);
    expect(first).toEqual([false, true]);                                     // nessuna memoria da azzerare prima della foto
    expect(t.generateMipmaps).toBe(true); expect(t.isVideoTexture).toBeFalsy();
    expect(Math.max(...piece.map((a) => a[2].byteLength))).toBeLessThan(1.6e6); expect(piece.reduce((n, a) => n + a[2].byteLength, 0)).toBe(2048 * 2048 * (how.mono ? 1 : 4));
    const [copy, minis] = log.slice(-2); expect(copy[0]).toBe('copia'); expect(copy[1].slice(2, 6)).toEqual([0, 0, 2048, 2048]); expect(copy[1][8]).toBe(0); expect(minis).toBe('miniature'); expect(log.filter((x) => x[0] === 'copia').length).toBe(1);
  }
});
test('le foto coi colori sRGB non passano dall’area di transito: su Mac resterebbero troppo chiare', async () => {
  stub(); vi.stubGlobal('Worker', undefined); const { photo, upload } = await import('./pixels'), copy = [], buffers = [];
  const gl = { texSubImage2D: (...a) => copy.push(a), createBuffer: () => buffers.push(1), pixelStorei() {}, generateMipmap() {} };
  const t = await photo('/a').userData.here; t.colorSpace = 'srgb'; for (const it = upload({ ...fakeGpu(), getContext: () => gl }, t); !it.next().done;);
  expect(buffers).toEqual([]); expect(copy.length).toBe(1); expect(copy[0].slice(2, 6)).toEqual([0, 0, 2048, 2048]); expect(copy[0][8].byteLength).toBe(2048 * 2048 * 4);
});
test('ogni foto pesante ha il suo fotogramma: mai due insieme', async () => {
  stub(); vi.stubGlobal('Worker', undefined); const { photo, send } = await import('./pixels'); let frame = 0; const at = [];
  vi.stubGlobal('requestAnimationFrame', (f) => setTimeout(() => { frame++; f(); }, 1)); const r = { ...fakeGpu(), getContext: () => new Proxy({}, { get: (_, k) => (k === 'texSubImage2D' ? () => at.push(frame) : () => {}) }) };
  for (let i = 0; i < 4; i++) { const t = photo('/a'); t.colorSpace = 'srgb'; await send(r, t); }
  expect(new Set(at).size).toBe(4);
});
