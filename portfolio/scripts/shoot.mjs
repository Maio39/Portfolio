// Prove nel browser vero, senza finestra e senza dipendenze.
// shoot({ url, width, height, dpr, reducedMotion, lang, steps }) => risultati dei passi 'eval'
// free: senza limite di fotogrammi, per misurare quanto margine resta
// passi: { scroll: 0..1 } | { wait: ms } | { shot: 'file.jpg' } | { eval: 'js' } | { pointer: [x, y] } | { click: 'css' } | { key: 'Escape' } | { goto: url } | { size: [w, h] } | { cdp: ['Metodo', parametri], keep: true per averne la risposta }
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function shoot({ url, width = 1440, height = 810, dpr = 1, reducedMotion = false, lang = 'it-IT', free = false, steps = [] }) {
  const profile = mkdtempSync(join(tmpdir(), 'shoot-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=metal', '--enable-gpu', '--no-first-run', ...(free ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []), `--lang=${lang}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const closed = new Promise((r) => chrome.once('exit', r));
  try {
    const port = await new Promise((ok, no) => {
      let log = '';
      chrome.stderr.on('data', (d) => { log += d; const m = log.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); });
      setTimeout(() => no(new Error('Chrome non si avvia')), 15000).unref();
    });
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
    const wait = new Map(), errors = []; let id = 0;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); }
      else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? 'errore');
      else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
    const run = async (expression) => { const r = (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? expression); return r?.result?.value; };
    const open = async (u) => { await send('Page.navigate', { url: u }); for (let i = 0; i < 80; i++) { await sleep(100); if (await run('document.readyState === "complete" && !!document.querySelector("main")').catch(() => false)) return; } throw new Error(`Pagina non pronta: ${u}`); };
    await send('Runtime.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: width < 700 });
    await send('Emulation.setLocaleOverride', { locale: lang });
    await send('Network.setUserAgentOverride', { userAgent: (await run('navigator.userAgent')).replace('Headless', ''), acceptLanguage: lang });
    if (reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await open(url);
    const out = [];
    for (const s of steps) {
      if ('goto' in s) await open(s.goto);
      if ('size' in s) await send('Emulation.setDeviceMetricsOverride', { width: s.size[0], height: s.size[1], deviceScaleFactor: dpr, mobile: width < 700 });
      if ('scroll' in s) await run(`scrollTo({ top: ${s.scroll} * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' })`);
      if ('cdp' in s) { const r = await send(...s.cdp); if (s.keep) out.push(r.result); }
      if ('wait' in s) await sleep(s.wait);
      if ('eval' in s) out.push(await run(s.eval));
      if ('pointer' in s) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s.pointer[0], y: s.pointer[1] });
      if ('click' in s) {
        const p = await run(`(() => { const r = document.querySelector(${JSON.stringify(s.click)})?.getBoundingClientRect(); return r && [r.x + r.width / 2, r.y + r.height / 2]; })()`);
        if (!p) throw new Error(`Elemento non trovato: ${s.click}`);
        for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      }
      if ('key' in s) for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: s.key, code: s.key, windowsVirtualKeyCode: { Escape: 27, Tab: 9, Enter: 13 }[s.key] });
      if ('shot' in s) { const r = await send('Page.captureScreenshot', s.shot.endsWith('.png') ? { format: 'png' } : { format: 'jpeg', quality: 88 }); mkdirSync(dirname(s.shot), { recursive: true }); writeFileSync(s.shot, Buffer.from(r.result.data, 'base64')); }
    }
    ws.close();
    return Object.assign(out, { errors });
  } finally {
    chrome.kill(); await closed; chrome.stderr.destroy();   // altrimenti il programma resta in attesa
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}
