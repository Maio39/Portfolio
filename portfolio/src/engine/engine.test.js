import { STAGES } from '../content/stages';
import { createCast } from './cast';
import { locate, nearScene, yOf } from './director';
import { createQuality, nextDpr } from './quality';
import { createStage } from './stage';

const list = STAGES.filter((s) => s.id !== 'mondo');
const plan = (vh, stages = list) => { let top = 0; return { vh, stages: stages.map((s) => { const height = s.length * vh, r = { ...s, top, height }; top += height; return r; }) }; };
const L = plan(800), row = (id) => L.stages.find((s) => s.id === id), edge = (id) => row(id).top - 400, end = L.stages.at(-1).top + L.stages.at(-1).height - 800;
const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

test('dall’inizio alla fine del viaggio', () => {
  expect(locate(0, L)).toMatchObject({ stage: 'alba', local: 0, scene: 'dawn', sceneP: 0, veil: 0, prev: null, next: 'forest' });
  expect(locate(end, L)).toMatchObject({ stage: 'contatti', local: 1, scene: 'lake', sceneP: 1, veil: 0, next: null });
  expect(locate(-50, L).local).toBe(0); expect(locate(end + 99, L).local).toBe(1);
});
test('a metà di ogni tappa si è a metà della sua parte di scena', () => L.stages.forEach((s) => {
  const r = locate(yOf({ stage: s.id, local: 0.5 }, L), L);
  expect(r.stage).toBe(s.id); expect(r.local).toBeCloseTo(0.5); expect(r.sceneP).toBeCloseTo((s.span[0] + s.span[1]) / 2);
}));
test('il velo copre solo il cambio di luogo', () => {
  expect(locate(edge('sentiero'), L).veil).toBe(1); expect(locate(edge('sentiero') - 1, L).veil).toBe(1);
  expect(locate(edge('salita'), L).veil).toBe(0); expect(locate(edge('meditazione'), L).veil).toBe(0);
});
test('un link diretto arriva con il velo già aperto', () => L.stages.forEach((s) => { const r = locate(s.top, L); expect(r.stage).toBe(s.id); expect(r.veil).toBe(0); }));
test('ruotare lo schermo lascia nello stesso punto', () => {
  const B = plan(390);
  for (let y = 0; y <= end; y += 777) { const a = locate(y, L), b = locate(yOf(a, B), B); expect(b.stage).toBe(a.stage); expect(b.local).toBeCloseTo(a.local, 5); }
});
test('si prepara la scena verso cui si sta andando', () => {
  const at = (stage, local) => nearScene(locate(yOf({ stage, local }, L), L));
  expect(at('bosco', 0.5)).toBe('ridge'); expect(at('bosco', 0.1)).toBe('dawn'); expect(at('bosco', 0.3)).toBeNull(); expect(at('sentiero', 0.9)).toBeNull();
  expect(at('alba', 0.05)).toBeNull(); expect(at('alba', 0.15)).toBe('forest');   // il bosco è la scena più pesante: si parte appena si scorre
});

const stock = (over = {}) => {
  const alive = new Set(), seen = []; let most = 0;
  const scenes = Object.fromEntries(['dawn', 'forest', 'ridge', 'lake'].map((n) => [n, { still: `${n}.webp`, open: async () => ({ create: () => { alive.add(n); seen.push(n); most = Math.max(most, alive.size); return { load: async () => { if (n === over.broken) throw new Error('rete'); }, resize() {}, update: over.update ?? (() => {}), render() {}, dispose: () => alive.delete(n) }; } }) }]));
  return { scenes, alive, seen, most: () => most };
};
test('mai più di due scene vive, avanti e indietro', async () => {
  const s = stock(), cast = createCast({ scenes: s.scenes, ctx: {} }); let now = 0;
  for (const dir of [1, -1]) for (let k = 0; k <= 200; k++) { const r = locate(end * (dir > 0 ? k : 200 - k) / 200, L); cast.want(r.scene, nearScene(r), (now += 50)); await settle(); }
  expect(new Set(s.seen).size).toBe(4); expect(s.most()).toBe(2);
});
test('trascinando in fretta la barra non si caricano le scene di passaggio', async () => {
  const s = stock(), cast = createCast({ scenes: s.scenes, ctx: {} });
  for (const [n, t] of [['dawn', 0], ['forest', 500], ['ridge', 530], ['lake', 560], ['lake', 700]]) { cast.want(n, null, t); await settle(); }
  expect(s.seen).toEqual(['dawn', 'lake']); expect(cast.get('lake').state).toBe('ready');
});
test('una scena che non si carica è segnata, senza errori', async () => {
  const s = stock({ broken: 'dawn' }), cast = createCast({ scenes: s.scenes, ctx: {} });
  cast.want('dawn', null, 0); await settle();
  expect(cast.get('dawn').state).toBe('failed'); expect(s.alive.size).toBe(0);
  cast.want('sconosciuta', null, 999); cast.want('sconosciuta', null, 1200); expect(cast.get('sconosciuta').state).toBe('failed');
});

test('la qualità scende se fatica e risale se avanza', () => {
  expect(nextDpr({ fps: 40, dpr: 1.5, cap: 2 })).toBeLessThan(1.5); expect(nextDpr({ fps: 20, dpr: 0.9, cap: 2 })).toBe(0.85);
  expect(nextDpr({ fps: 60, dpr: 1.5, cap: 2 })).toBeGreaterThan(1.5); expect(nextDpr({ fps: 60, dpr: 1.98, cap: 2 })).toBe(2);
  expect(nextDpr({ fps: 58, dpr: 1.5, cap: 2 })).toBe(1.5);
});
test('la qualità non fa avanti e indietro', () => {
  const q = createQuality(2); let changes = 0, was = q.dpr;
  for (let i = 0; i < 3000; i++) { q.frame(q.dpr > 1.4 ? 25 : 16.6); if (q.dpr !== was) { changes++; was = q.dpr; } }
  expect(q.dpr).toBeLessThanOrEqual(1.4); expect(changes).toBeLessThan(8);
});

// ogni prova comincia da fermi: lo scorrimento di quella prima non conta
const clock = performance.now.bind(performance); let ahead = 0; performance.now = () => clock() + ahead; beforeEach(() => { ahead += 1000; });
const setup = (over, more) => {
  document.body.innerHTML = `<div id="r"><div data-back></div><canvas></canvas><div data-veil></div></div><main>${list.map((s) => `<section id="${s.id}"><div class="chapter-body"></div></section>`).join('')}</main>`;
  const s = stock(over), root = document.getElementById('r'), canvas = root.querySelector('canvas'), onFail = vi.fn(), draws = [];
  const renderer = { clear: vi.fn(), setPixelRatio() {}, setSize() {}, dispose: vi.fn() }; let y = 0;
  const stage = createStage(root, { scenes: s.scenes, stages: list, onFail, makeRenderer: () => renderer, measure: () => L, scrollY: () => y, manual: true, ...more });
  return { ...s, root, canvas, onFail, stage, renderer, draws, to: (v) => { y = v; }, veil: () => +root.querySelector('[data-veil]').style.opacity, back: () => [...root.querySelectorAll('[data-back] img')].filter((i) => i.style.visibility !== 'hidden').map((i) => i.src).join() };
};
test('finché la scena non è pronta c’è il velo, poi si apre', async () => {
  const s = setup(); s.stage.frame(0); expect(s.veil()).toBe(1); expect(s.canvas.style.visibility).toBe('hidden');
  await settle(); for (let t = 16; t < 1500; t += 16) s.stage.frame(t);
  expect(s.veil()).toBe(0); expect(s.canvas.style.visibility).toBe('visible');
});
test('se una scena non si carica resta la sua immagine ferma', async () => {
  const s = setup({ broken: 'dawn' }); s.stage.frame(0); await settle(); for (let t = 16; t < 1500; t += 16) s.stage.frame(t);
  expect(s.back()).toContain('dawn.webp'); expect(s.canvas.style.visibility).toBe('hidden'); expect(s.veil()).toBe(0); expect(s.onFail).toHaveBeenCalledWith('load', 'dawn');
});
test('un errore durante il disegno non ferma la pagina', async () => {
  const s = setup({ update: () => { throw new Error('x'); } }); s.stage.frame(0); await settle();
  expect(() => { s.stage.frame(16); s.stage.frame(32); }).not.toThrow(); expect(s.back()).toContain('dawn.webp');
});
test('se la scheda grafica si blocca restano immagine e testo', async () => {
  const s = setup(); s.stage.frame(0); await settle(); s.stage.frame(16);
  s.canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); s.stage.frame(32); await settle(); s.to(row('bosco').top + 900); s.stage.frame(3000); await settle(); s.stage.frame(3200);
  expect(s.onFail).toHaveBeenCalledWith('lost', undefined); expect(s.back()).toContain('forest.webp'); expect(s.alive.size).toBe(0);
  s.canvas.dispatchEvent(new Event('webglcontextrestored')); s.stage.frame(3400); await settle(); s.stage.frame(3600);
  expect(s.canvas.style.visibility).toBe('visible');
});
test('con "riduci movimento" la scena resta ferma dentro la tappa', async () => {
  const seen = []; vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
  const s = setup({ update: (f) => seen.push([f.p, f.time]) }); s.stage.frame(0); await settle();
  for (let k = 1; k < 9; k++) { s.to(k * 90); s.stage.frame(k * 100); }
  expect(new Set(seen.map(String))).toEqual(new Set(['0.5,0'])); vi.restoreAllMocks();
});
test('chiudendo si libera tutto', async () => { const s = setup(); s.stage.frame(0); await settle(); s.stage.dispose(); expect(s.alive.size).toBe(0); expect(s.renderer.dispose).toHaveBeenCalled(); });
test('se il computer è bloccato a 30 fotogrammi (risparmio energetico) la nitidezza resta alta', () => {
  const q = createQuality(1.5); for (let i = 0; i < 1500; i++) q.frame(33.3);
  expect(q.dpr).toBe(1.5);
  for (let i = 0; i < 900; i++) q.frame(33.3);
  expect(q.dpr).toBe(1.5);
});
test('se abbassare la nitidezza serve davvero, resta bassa', () => {
  const q = createQuality(2); for (let i = 0; i < 1500; i++) q.frame(q.dpr > 1 ? 33.3 : 16.6);
  expect(q.dpr).toBeLessThanOrEqual(1.1);
});
test('la rotella a scatti diventa un movimento continuo', async () => {
  const seen = [], s = setup({ update: (f) => seen.push(f.p) }); s.stage.frame(0); await settle(); for (let t = 16; t < 1500; t += 16) s.stage.frame(t);
  s.to(1200); const target = locate(1200, L).sceneP; seen.length = 0; for (let t = 1500; t < 5000; t += 16) s.stage.frame(t);
  expect(seen[0]).toBeLessThan(target * 0.2); expect(seen.every((p, i) => !i || p >= seen[i - 1])).toBe(true); expect(seen.at(-1)).toBeCloseTo(target, 3);
});
test('mentre la scena si carica si vede già la sua immagine ferma, poi il 3D la sostituisce piano', async () => {
  let go; const s = setup(), open = s.scenes.dawn.open; s.scenes.dawn.open = async () => { await new Promise((r) => { go = r; }); return open(); };
  s.stage.frame(0); expect(s.back()).toBe(''); await settle(); s.stage.frame(16); expect(s.back()).toContain('dawn.webp'); expect(s.veil()).toBe(0); go();
  await settle(); s.stage.frame(32); expect(+s.canvas.style.opacity).toBeLessThan(0.2); for (let t = 48; t < 1000; t += 16) s.stage.frame(t);
  expect(+s.canvas.style.opacity).toBe(1);
});
test('una scena che sa riposare si crea una volta sola e al ritorno ricarica solo il pesante', async () => {
  const log = [], sleepy = { open: async () => ({ create: () => { log.push('crea'); return { load: async () => log.push('carica'), resize() {}, sleep: () => log.push('riposa'), dispose: () => log.push('libera') }; } }) };
  const s = stock(), cast = createCast({ scenes: { ...s.scenes, dawn: sleepy }, ctx: {} });
  for (const [n, t] of [['dawn', 0], ['ridge', 1000], ['ridge', 1200], ['dawn', 2000], ['dawn', 2200]]) { cast.want(n, null, t); await settle(); }
  expect(log).toEqual(['crea', 'carica', 'riposa', 'carica']); expect(cast.get('dawn').state).toBe('ready');
  cast.clear(); expect(log.at(-1)).toBe('libera'); expect(log.filter((x) => x === 'libera')).toHaveLength(1);
});
test('dove non c’è una scena la scheda grafica resta sveglia, e con la scena non si disegna altro', async () => {
  const s = setup({ broken: 'dawn' }); s.stage.frame(0); await settle(); for (let t = 16; t < 2016; t += 16) s.stage.frame(t);
  expect(s.renderer.clear.mock.calls.length).toBeGreaterThan(100);
  const ok = setup(); ok.stage.frame(0); await settle(); ok.stage.frame(16); ok.renderer.clear.mockClear(); for (let t = 32; t < 500; t += 16) ok.stage.frame(t);
  expect(ok.renderer.clear).not.toHaveBeenCalled();
});
test('una scena si scalda a pezzi prima di comparire, con l’immagine ferma davanti', async () => {
  const s = setup(); let left = 3; const seen = []; const open = s.scenes.dawn.open;
  s.scenes.dawn.open = async () => { const m = await open(); return { create: (c) => Object.assign(m.create(c), { warm: () => { seen.push('scalda'); return left-- === 0; }, render: () => seen.push('disegna') }) }; };
  s.stage.frame(0); await settle(); for (let t = 16; t < 160; t += 16) s.stage.frame(t);
  expect(seen.slice(0, 5)).toEqual(['scalda', 'scalda', 'scalda', 'scalda', 'disegna']); expect(seen.slice(5)).not.toContain('scalda');
});
test('un singolo inciampo non cambia la nitidezza, una fatica vera sì', () => {
  const q = createQuality(1.5); for (let i = 0; i < 450; i++) q.frame(i % 45 === 20 ? 120 : 16.7); expect(q.dpr).toBe(1.5);
  for (let i = 0; i < 45; i++) q.frame(i % 3 ? 16.7 : 33.4); expect(q.dpr).toBeLessThan(1.5);
});
test('col dito la scena risponde al tocco, non allo scorrimento; col mouse subito', async () => {
  const s = setup(), tap = vi.fn(), open = s.scenes.dawn.open; s.scenes.dawn.open = async () => { const m = await open(); return { create: (c) => Object.assign(m.create(c), { tap }) }; };
  s.stage.frame(0); await settle(); s.stage.frame(16);
  const send = (type, pointerType, clientY) => { const e = new Event(type, { bubbles: true }); Object.assign(e, { pointerType, clientX: 5, clientY }); document.querySelector('main').dispatchEvent(e); };
  send('pointerdown', 'touch', 10); send('pointercancel', 'touch', 60); send('pointerdown', 'touch', 10); send('pointerup', 'touch', 80); expect(tap).not.toHaveBeenCalled();
  send('pointerdown', 'touch', 10); send('pointerup', 'touch', 12); expect(tap).toHaveBeenCalledTimes(1);
  send('pointerdown', 'mouse', 10); send('pointerup', 'mouse', 12); expect(tap).toHaveBeenCalledTimes(2);
});
test('con "riduci movimento" si ridisegna finché la scena non è nitida, poi basta', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
  const s = setup(), open = s.scenes.dawn.open; let n = 0; s.scenes.dawn.open = async () => { const m = await open(); return { create: (c) => Object.defineProperty(Object.assign(m.create(c), { render() { n++; } }), 'busy', { get: () => n < 5 }) }; };
  s.stage.frame(0); await settle(); for (let t = 16; t < 400; t += 16) s.stage.frame(t); expect(n).toBe(5); vi.restoreAllMocks();
});

test('mentre si legge la prima tappa si preparano tutte le scene, prima quella in vista, e nessuna si ricarica più', async () => {
  const s = setup(), log = []; let t = 0;
  for (const k of Object.keys(s.scenes)) s.scenes[k].open = async () => ({ create: () => ({ load: async () => { log.push(k); }, resize() {}, update() {}, render() {}, sleep() { log.push(`riposa ${k}`); }, dispose() {} }) });
  for (; t < 1200; t += 16) { s.stage.frame(t); await settle(); }
  const names = [...new Set(list.map((x) => x.scene))].filter((k) => s.scenes[k]); expect(log[0]).toBe('dawn'); expect([...log].sort()).toEqual([...names].sort());
  for (const id of ['bosco', 'alba']) { s.to(row(id).top + 10); for (let i = 0; i < 60; i++, t += 16) { s.stage.frame(t); await settle(); } }
  expect(log).toHaveLength(names.length);
});
test('dopo un blocco della scheda grafica si tiene in memoria solo il minimo', async () => {
  const s = stock(), cast = createCast({ scenes: s.scenes, ctx: {}, all: Object.keys(s.scenes) });
  cast.want('dawn', 'forest', 0); await settle(); cast.want('dawn', 'forest', 200, true); await settle(); expect(s.alive.size).toBe(Object.keys(s.scenes).length);
  cast.clear(); cast.spare(); cast.want('dawn', 'forest', 400); await settle(); cast.want('dawn', 'forest', 600); await settle(); expect(s.alive.size).toBe(2);
});
test('passando a una scena già preparata non c’è attesa: niente velo e niente immagine ferma', async () => {
  const s = setup(); for (const k of Object.keys(s.scenes)) s.scenes[k].open = async () => ({ create: () => ({ load: async () => {}, resize() {}, update() {}, render() {}, sleep() {}, dispose() {} }) });
  let t = 0; for (; t < 1600; t += 16) { s.stage.frame(t); await settle(); }
  const end = row('bosco').top + 900; for (let y = 0; y <= end; y += 60, t += 16) { s.to(y); s.stage.frame(t); await settle(); expect([y, s.canvas.style.visibility, +s.canvas.style.opacity]).toEqual([y, 'visible', 1]); }
});
test('anche saltando di colpo a una scena pronta non torna l’immagine ferma', async () => {
  const s = setup(); let t = 0; for (; t < 1600; t += 16) { s.stage.frame(t); await settle(); }
  s.to(row('bosco').top + 900); s.stage.frame(t); expect([s.canvas.style.visibility, +s.canvas.style.opacity, s.veil()]).toEqual(['visible', 1, 0]);
});
test('durante l’apertura non si disegna e si racconta a che punto sono le scene; poi parte l’alba', async () => {
  let held = true; const told = [], s = setup({}, { hold: () => held, onProgress: (v) => told.push(v) }); let t = 0;
  for (; t < 800; t += 16) { s.stage.frame(t); await settle(); }
  expect(told[0]).toBeLessThan(0.3); expect(told.at(-1)).toBe(1); expect(told.every((v, i) => !i || v >= told[i - 1])).toBe(true); expect(s.canvas.style.visibility).toBe('hidden');
  held = false; s.stage.frame(t); expect([s.canvas.style.visibility, +s.canvas.style.opacity, s.veil()]).toEqual(['visible', 1, 0]);   // l'apertura copre già il cambio
  for (; t < 2400; t += 16) s.stage.frame(t); expect(s.canvas.style.visibility).toBe('visible'); expect(+s.canvas.style.opacity).toBe(1);
});
test('se la scheda grafica si blocca durante l’apertura si entra lo stesso', async () => {
  const told = [], s = setup({}, { hold: () => true, onProgress: (v) => told.push(v) }); s.stage.frame(0); await settle(); s.canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true })); s.stage.frame(16); expect(told.at(-1)).toBe(1);
});
