// npm run look: percorre tutto il viaggio, misura la coerenza e affianca le tappe in bozze-v3/coerenza.jpg.
// npm run look bosco: solo quella tappa e il cambio che la precede, senza immagine (più rapido).
// Esce con errore se: la tinta del filo cambia, i colori saltano a un cambio di luogo, un testo si legge male.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { LIMITS, decodePng, inThreadRange, jump, textContrast, threadHue } from './look-measure.mjs';
import { shoot } from './shoot.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), SHEET = join(ROOT, '../bozze-v3/coerenza.jpg');
const DEVICES = [{ name: 'computer', width: 1440, height: 810 }, { name: 'telefono', width: 390, height: 844 }];
const MOMENTS = [['inizio', 0.15], ['metà', 0.5], ['fine', 0.85]], round = (v, n = 1) => +v.toFixed(n);

// Prima della pagina: un interruttore che ferma il tempo delle scene, così due foto si possono confrontare.
const CLOCK = `{ const raf = window.requestAnimationFrame.bind(window); let last = 0; window.__hold = false; window.requestAnimationFrame = (f) => raf((t) => { if (!window.__hold) last = t; f(last); }); }`;

// Dentro la pagina: arrivare in un punto del viaggio, riconoscere il filo, leggere dove sono i testi.
const HELPERS = (base) => `(async () => {
  const [{ measureLayout, yOf }, { visibleStages }, { facts }] = await Promise.all(['engine/director', 'content/stages', 'content/facts'].map((f) => import('${base}src/' + f + '.js')));
  const stages = visibleStages(facts), layout = () => measureLayout(stages), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (q) => document.querySelector(q);
  const style = document.createElement('style'); document.head.append(style);
  const L = window.__look = { thread: null,
    css(s) { style.textContent = s; },
    async go(stage, local, scene) {
      scrollTo({ top: yOf({ stage, local }, layout()), behavior: 'instant' }); L.thread = null; await sleep(300);
      for (let i = 0; scene && i < 300; i++) { const c = $('.backdrop canvas'); if (getComputedStyle(c).visibility === 'visible' && +c.style.opacity === 1) break; await sleep(100); if (i === 299) throw new Error('scena mai pronta: ' + stage); }
      await sleep(scene ? 1100 : 300);
    },
    async edge(i, side) { const s = layout().stages[i]; scrollTo({ top: Math.round(s.top - innerHeight / 2) + side * 3, behavior: 'instant' }); await sleep(600); return +$('[data-veil]').style.opacity; },
    async texts() {
      const out = [], walk = document.createTreeWalker($('#root') ?? document.body, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        const e = n.parentElement; if (!n.textContent.trim() || e.closest('.sr, .skip, .rail')) continue;
        const cs = getComputedStyle(e); if (cs.visibility === 'hidden') continue;
        let alpha = 1; for (let p = e; p; p = p.parentElement) alpha *= +getComputedStyle(p).opacity;
        if (alpha < 0.95) continue;                              // sta entrando o uscendo
        const m = cs.color.match(/[\\d.]+/g).map(Number), range = document.createRange(), bar = e.closest('.bar'), low = $('.bar').getBoundingClientRect().bottom; range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 3 && r.top >= (bar ? 0 : low) && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth) out.push({ text: n.textContent.trim().slice(0, 24), x: r.x, y: r.y, w: r.width, h: r.height, color: m.slice(0, 3), alpha: (m[3] ?? 1) * alpha });
      }
      return JSON.stringify(out);
    },
  };
  // il filo si riconosce mentre viene disegnato, senza aggiungere nulla al sito
  const lib = performance.getEntriesByType('resource').map((r) => r.name).find((u) => /deps\\/three\\.js/.test(u));
  (await import(lib)).Object3D.prototype.onBeforeRender = function (r, s, c, g, m) { if (m?.uniforms?.twist) L.thread = this; };
  return JSON.stringify(stages);
})()`;
const BARE = '#root > *:not(.backdrop):not(:has(.backdrop)), .bar, .rail, .journey, .scrim, [data-veil], .breath { visibility: hidden !important } .journey *, .bar *, .rail * { visibility: hidden !important }';
const NO_LETTERS = '* { -webkit-text-fill-color: transparent !important; transition: none !important } .bar a::after, .bar button::after { visibility: hidden !important }';

async function visit({ url, base, stages, scenes, device, dir, inject, only }) {
  const file = (n) => join(dir, `${device.name}-${n}.png`), evals = [], steps = [], ask = (name, js) => { evals.push(name); steps.push({ eval: js }); };
  steps.push({ cdp: ['Page.addScriptToEvaluateOnNewDocument', { source: CLOCK }] }, { goto: `${url}?controlla` }, { wait: 1500 }); ask('stages', HELPERS(base));
  if (inject) ask('inject', inject);
  const mine = stages.filter((s) => !only || only.includes(s.id));
  for (const s of mine) for (const [k, [, local]] of MOMENTS.entries()) {
    const id = `${s.id}-${k}`, built = Boolean(scenes[s.scene]);
    ask('', `__look.go('${s.id}', ${local}, ${built})`); steps.push({ shot: file(id) });
    ask(`texts ${id}`, `(async () => { const t = await __look.texts(); __look.css(${JSON.stringify(NO_LETTERS)}); return t; })()`); steps.push({ wait: 150 }, { shot: file(`${id}-sfondo`) });
    if (built) {
      ask('', `__look.css(${JSON.stringify(BARE)}); window.__hold = true; 1`); steps.push({ wait: 350 }, { shot: file(`${id}-filo`) });
      ask(`thread ${id}`, '__look.thread ? ((__look.thread.visible = false), true) : false'); steps.push({ wait: 350 }, { shot: file(`${id}-senza`) });
      ask('', 'if (__look.thread) __look.thread.visible = true; window.__hold = false; 1');
    }
    ask('', "__look.css(''); 1");
  }
  const turns = stages.flatMap((s, i) => (i && stages[i - 1].scene !== s.scene && (!only || only.includes(s.id)) ? [{ i, id: `${stages[i - 1].id}>${s.id}` }] : []));
  for (const { i, id } of turns) {
    ask('', `__look.css(${JSON.stringify(BARE.replace(', [data-veil]', ''))}); 1`);
    for (const side of [-1, 1]) { ask(`veil ${id} ${side}`, `__look.edge(${i}, ${side})`); steps.push({ shot: file(`${id.replace('>', '-')}${side}`) }); }
  }
  const got = await shoot({ url, ...device, steps });
  return { turns, mine, file, answers: Object.fromEntries(evals.map((n, i) => [n, got[i]]).filter(([n]) => n)), errors: got.errors };
}

function judge({ turns, mine, file, answers, errors }, scenes, device) {
  const rows = [], bad = [], open = (n) => decodePng(readFileSync(file(n))), note = (kind, where, value, ok) => { rows.push({ device, kind, where, value, ok }); if (ok === false) bad.push(`${device}, ${where}: ${kind} ${value}`); };
  for (const s of mine) {
    if (scenes[s.scene]) {
      const ids = MOMENTS.map((_, k) => `${s.id}-${k}`).filter((id) => answers[`thread ${id}`]), h = threadHue(ids.map((id) => [open(`${id}-filo`), open(`${id}-senza`)]));
      // sotto i 150 punti il filo è un capello lontano nella foschia: la tinta letta cambia da un giro all'altro e non si giudica
      note('tinta del filo', s.id, !ids.length ? 'filo non trovato nella scena' : h.pixels < 150 ? 'filo troppo lontano per giudicarlo' : `${round(h.hue)}° (${h.each.map((e) => (e.pixels < 20 ? '-' : round(e.hue))).join(', ')})`, !ids.length ? false : h.pixels < 150 ? undefined : inThreadRange(h.hue));
    } else note('tinta del filo', s.id, 'scena non ancora costruita', undefined);
    const seen = MOMENTS.flatMap(([when], k) => { const id = `${s.id}-${k}`, back = open(`${id}-sfondo`); return JSON.parse(answers[`texts ${id}`]).map((b) => ({ ...b, when, value: textContrast(back, b) })); }).filter((b) => b.value).sort((a, b) => a.value - b.value);
    const weak = [...new Map(seen.filter((b) => b.value < LIMITS.contrast).reverse().map((b) => [`${b.text}`, b])).values()].reverse();
    note('contrasto dei testi', s.id, seen.length ? `minimo ${round(seen[0].value, 2)}:1${weak.length ? ` ${weak.map((b) => `"${b.text}" ${round(b.value, 2)} (${b.when})`).join('; ')}` : ''}` : 'nessun testo', seen.length ? !weak.length : false);
  }
  for (const { id } of turns) {
    const veil = [-1, 1].map((x) => answers[`veil ${id} ${x}`]), d = jump(...[-1, 1].map((x) => open(`${id.replace('>', '-')}${x}`)));
    note('salto di colore', id, `${round(d, 2)}/255, velo ${veil.join(' e ')}`, d <= LIMITS.jump && veil.every((v) => v === 1));
  }
  errors.forEach((e) => bad.push(`${device}: errore nella pagina: ${e}`));
  return { rows, bad };
}

// Il foglio: ogni riga una tappa, computer e telefono affiancati a inizio, metà e fine.
async function sheet({ dir, stages, rows, out }) {
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`), pics = (s, d, w) => MOMENTS.map((_, k) => `<img width="${w}" src="${d}-${s.id}-${k}.png">`).join('');
  const line = (r) => `<li class="${r.ok === false ? 'no' : r.ok ? 'si' : ''}"><b>${esc(r.device)}, ${esc(r.kind)}</b> ${esc(r.value)}</li>`, turns = rows.filter((r) => r.kind === 'salto di colore');
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#14141a;color:#fffdf3;font:15px/1.4 system-ui}main{padding:24px;width:1752px}section{display:grid;grid-template-columns:1344px 1fr;gap:4px 0;margin-bottom:22px}h2{grid-column:1/-1;font-size:22px;margin:0}div{display:flex;gap:4px;align-items:start}ul{grid-column:1/-1;list-style:none;padding:0;margin:4px 0;columns:2}.si b::before{content:"ok  "}.no{color:#ffb4a6}.no b::before{content:"NO  "}</style><main>${stages.map((s) => `<section><h2>${s.id}</h2><div>${pics(s, 'computer', 444)}</div><div>${pics(s, 'telefono', 132)}</div><ul>${rows.filter((r) => r.where === s.id).map(line).join('')}</ul></section>`).join('')}<section><h2>Cambi di luogo</h2><ul>${turns.map((r) => line({ ...r, value: `${r.where}: ${r.value}` })).join('')}</ul></section></main>`;
  writeFileSync(join(dir, 'foglio.html'), html); mkdirSync(dirname(out), { recursive: true });
  const url = pathToFileURL(join(dir, 'foglio.html')).href, height = (await shoot({ url, width: 1800, height: 900, steps: [{ wait: 300 }, { eval: 'document.documentElement.scrollHeight' }] }))[0];
  await shoot({ url, width: 1800, height, steps: [{ wait: 500 }, { shot: out }] });
}

// inject: codice da eseguire nella pagina, per provare che i misuratori si accorgano di un difetto. only: solo alcune tappe.
export async function look({ devices = DEVICES, inject, only, out = SHEET } = {}) {
  const server = await createServer({ root: ROOT, configFile: join(ROOT, 'vite.config.js'), cacheDir: join(ROOT, 'node_modules/.vite-look'), logLevel: 'error', optimizeDeps: { include: ['three', 'react', 'react-dom/client', 'react-i18next', 'i18next', 'i18next-browser-languagedetector'] }, server: { port: 5190, hmr: false, watch: null } });
  const dir = mkdtempSync(join(tmpdir(), 'look-'));
  try {
    await server.listen(); const url = server.resolvedUrls.local[0], base = new URL(url).pathname;
    const [{ SCENES }, { visibleStages }, { facts }] = await Promise.all(['scenes', 'content/stages', 'content/facts'].map((f) => server.ssrLoadModule(`/src/${f}.js`))), stages = visibleStages(facts), rows = [], bad = [];
    const visits = await Promise.all(devices.map((device) => visit({ url, base, stages, scenes: SCENES, device, dir, inject, only })));
    visits.forEach((v, i) => { const r = judge(v, SCENES, devices[i].name); rows.push(...r.rows); bad.push(...r.bad); });
    if (out) await sheet({ dir, stages, rows, out });
    return { rows, bad };
  } finally { await server.close(); rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv.slice(2), { rows, bad } = await look(only.length ? { only, out: null } : {});
  rows.forEach((r) => console.log(`${r.ok === false ? 'NO' : r.ok ? 'ok' : '--'}  ${r.device.padEnd(9)} ${r.kind.padEnd(20)} ${r.where.padEnd(20)} ${r.value}`));
  console.log(bad.length ? `\n${bad.length} da sistemare` : '\nTutto coerente'); process.exit(bad.length ? 1 : 0);
}
