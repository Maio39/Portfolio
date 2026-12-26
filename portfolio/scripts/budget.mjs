// npm run budget: costruisce il sito com'è in pubblicazione, lo percorre e somma i file scaricati davvero.
// I testi qui non sono compressi, su GitHub Pages sì: il peso vero è un po' più basso.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { verdict } from './budget-limits.mjs';
import { shoot } from './shoot.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), outDir = mkdtempSync(join(tmpdir(), 'budget-'));
const SUM = `JSON.stringify([...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].map((e) => [e.name.split('/').slice(4).join('/') || 'pagina', e.encodedBodySize]))`;
const WALK = `(async () => { performance.setResourceTimingBufferSize(2000); const wait = (ms) => new Promise((r) => setTimeout(r, ms)), c = document.querySelector('.backdrop canvas');
  for (const s of document.querySelectorAll('main section')) for (const k of [0.3, 0.6, 0.9]) { const r = s.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height * k - innerHeight / 2, behavior: 'instant' }); await wait(300); for (let i = 0; i < 100 && getComputedStyle(c).visibility !== 'visible'; i++) await wait(100); await wait(500); } })()`;
let failed = false;
try {
  await build({ root, logLevel: 'error', build: { outDir, emptyOutDir: true } });
  const server = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 0 } }), url = server.resolvedUrls.local[0];
  const devices = [['computer', 1792, 1010, 2], ['telefono', 390, 844, 3]];
  const all = await Promise.all(devices.map(async ([name, width, height, dpr]) => [name, await shoot({ url, width, height, dpr, steps: [{ wait: 5000 }, { eval: SUM }, { eval: WALK }, { wait: 1500 }, { eval: SUM }] })]));
  for (const [name, r] of all) {
    const [first, whole] = [r[0], r[2]].map((x) => JSON.parse(x)), total = (l) => l.reduce((a, [, b]) => a + b, 0);
    for (const v of verdict(name, { first: total(first), all: total(whole) })) { failed ||= !v.ok; console.log(`${v.ok ? 'ok' : 'NO'}  ${name.padEnd(9)} ${v.what.padEnd(16)} ${v.mb} MB su ${v.max}`); }
    whole.sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([n, b]) => console.log(`      ${(b / 1e6).toFixed(2)} MB  ${n}`));
    if (r.errors.length) { failed = true; console.log('NO ', name, r.errors); }
  }
  await new Promise((r) => { server.httpServer.close(r); server.httpServer.closeAllConnections?.(); });
} finally { rmSync(outDir, { recursive: true, force: true }); }
process.exitCode = failed ? 1 : 0;
