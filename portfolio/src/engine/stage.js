import * as THREE from 'three';
import { dayAt } from '../look/day';
import { moving, setDrawing, stepsDone, stir } from '../look/pace';
import { breath } from './breath';
import { cairns } from './cairns';
import { focus } from './focus';
import { createCast } from './cast';
import { locate, measureLayout, nearScene } from './director';
import { createQuality, dprCap } from './quality';

// distanza fra due colori #rrggbb, nel canale che cambia di più
export const apart = (a, b) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));
const css = (c) => `#${c.getHexString()}`;
// Chiedere alla scheda grafica se un programma ha errori ferma la pagina anche 100 ms: si fa solo nelle prove, con ?controlla
const webgl = (canvas) => { const r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); r.debug.checkShaderErrors = new URLSearchParams(window.location.search).has('controlla'); return r; };

// Un solo canvas dietro ai testi. root contiene [data-back] (immagine ferma o cielo), canvas, [data-veil].
// scenes = { nome: { still, open: () => import(...) } }; ogni scena segue il contratto create(ctx).
export function createStage(root, { scenes, stages, onFail = () => {}, makeRenderer = webgl, measure = () => measureLayout(stages), scrollY = () => window.scrollY, manual = false, hold = () => false, onProgress = () => {} }) {
  const canvas = root.querySelector('canvas'), back = root.querySelector('[data-back]'), veil = root.querySelector('[data-veil]'), bar = document.querySelector('.bar');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = new THREE.Vector2(), aim = new THREE.Vector2();
  const renderer = makeRenderer(canvas), small = Math.min(window.innerWidth, window.innerHeight) < 600;
  // chi ha poca memoria o risparmia dati tiene pronte solo la scena in vista e la vicina
  const thrifty = navigator.connection?.saveData || navigator.deviceMemory < 4, all = thrifty ? null : [...new Set(stages.map((s) => s.scene))].filter((n) => scenes[n]);
  const cast = createCast({ all, scenes, ctx: { renderer, small, reduced: calm.matches, base: import.meta.env.BASE_URL } });
  let width = 1, height = 1, layout = null, stale = true, lost = false, cover = 1, last = 0, raf = 0, shown = '', drawn = '', tint = '', ratio = 0, flow = 0, seen = null, marked = false, opened = false;
  const failed = new Set(), warm = new WeakSet();
  const quality = createQuality(2), stills = new Map();
  const stillReady = (url) => {
    if (!url) return false;
    if (!stills.has(url)) {
      // Safari apre un'immagine di sfondo solo quando la dipinge, e si ferma mezzo secondo: qui si apre prima, in disparte
      const i = new Image(), s = { i, open: false }; stills.set(url, s); i.alt = ''; i.decoding = 'async'; i.src = url;
      (i.decode?.() ?? Promise.resolve()).then(() => { s.open = true; }, () => {});
    }
    return stills.get(url).open;
  };
  // l'immagine ferma in vista; le altre restano nella pagina, nascoste e già aperte
  let inView = null;
  const showStill = (url) => {
    const i = url && stillReady(url) ? stills.get(url).i : null; if (i === inView) return;
    if (inView) inView.style.visibility = 'hidden';
    inView = i; if (i) { i.style.visibility = 'inherit'; if (!i.isConnected) back.append(i); }
  };
  const stillOf = (scene, stage) => { const one = scenes[scene]?.still, pick = one?.[stage] ?? one; return pick?.wide ? pick[width < height ? 'tall' : 'wide'] : pick; };

  function fit() {
    width = canvas.clientWidth || window.innerWidth; height = canvas.clientHeight || window.innerHeight;
    quality.limit(dprCap({ width, height, small, density: window.devicePixelRatio || 1 }));
    renderer.setSize(width, height, false); cast.each((s) => s.resize(width, height)); drawn = '';
  }
  const set = (el, key, value) => { if (el.style[key] !== value) el.style[key] = value; };

  // una scena in preparazione vale sempre un po' di più a ogni pezzo fatto, così il filo dell'apertura non si ferma mai
  const before = stepsDone(), score = (state) => ({ ready: 0.8, failed: 1, loading: 0.1 + 0.6 * (1 - Math.exp((before - stepsDone()) / 90)) })[state] ?? 0;
  const progress = (names) => names.reduce((sum, n) => { const x = cast.get(n); return sum + (x?.state === 'ready' && (!x.scene.warm || warm.has(x.scene)) ? 1 : score(x?.state)); }, 0) / names.length;

  function frame(now) {
    const ms = last ? now - last : 16; last = now; const dt = Math.min(ms / 1000, 0.1);
    if (stale) { stale = false; layout = measure(); fit(); }
    if (!layout.stages.length) return;
    const y = scrollY(); if (y !== seen) { if (seen !== null) stir(); seen = y; }
    const at = locate(y, layout), day = dayAt(at.stage, at.local, stages), reduced = calm.matches;
    const near = nearScene(at), e0 = lost ? null : cast.get(at.scene), done = e0?.state === 'failed' || (e0?.state === 'ready' && (!e0.scene.warm || warm.has(e0.scene)));
    if (!lost) { const free = done && !moving(); cast.want(at.scene, free ? near : null, now, free); }   // le altre scene aspettano che questa sia finita e che non si stia scorrendo
    const e = lost ? null : cast.get(at.scene);
    // chi è pronto ma non ancora in vista si prepara un pezzo per volta; poi il disegno vero copre tutto
    let one = true;   // una scena per fotogramma
    if (!lost && !moving()) cast.each((s) => { if (one && s.warm && !warm.has(s) && (s !== e?.scene || cover === 1)) { one = false; if (s.warm(renderer)) warm.add(s); drawn = ''; } });
    if (all && !marked && all.every((n) => { const x = cast.get(n); return x?.state === 'failed' || (x?.state === 'ready' && (!x.scene.warm || warm.has(x.scene))); })) { marked = true; performance.mark('scene pronte'); }   // serve a misurare l'attesa
    // durante l'apertura non si disegna: tutto il tempo va alle scene, e si racconta a che punto sono
    const held = hold();
    if (held) onProgress(lost ? 1 : Math.floor(progress(all ?? [at.scene]) * 50) / 50);
    const lifting = opened && !held; opened = held;
    let ready = !held && e?.state === 'ready' && (!e.scene.warm || warm.has(e.scene));

    setDrawing(ready);
    if (ready) {
      if (e.fitted !== width + height) { e.fitted = width + height; e.scene.resize(width, height); drawn = ''; }
      pointer.lerp(aim, 1 - Math.exp(-dt * 4));
      const s = layout.stages.find((x) => x.id === at.stage), dpr = Math.min(quality.dpr * (e.scene.detail ?? 1), e.scene.maxDpr ?? 9);
      // lo scorrimento a scatti della rotella diventa un movimento continuo, uguale per ogni scena
      flow = shown !== at.scene || cover === 1 ? at.sceneP : flow + (at.sceneP - flow) * (1 - Math.exp(-dt * 4.5));
      const p = reduced ? (s.span[0] + s.span[1]) / 2 : flow, key = `${at.scene} ${p} ${dpr} ${breath.value} ${focus.value} ${cairns.value}`;
      if (!reduced || drawn !== key || e.scene.busy) {   // con "riduci movimento" si disegna solo quando cambia tappa (o finché la scena non è nitida)
        try {
          if (ratio !== dpr) { ratio = dpr; renderer.setPixelRatio(dpr); }   // ridimensiona già da sé: farlo due volte costa uno scatto
          e.scene.update({ p, dt, time: reduced ? 0 : now / 1000, pointer: reduced ? pointer.set(0, 0) : pointer, reduced, breath: breath.value, day: reduced ? dayAt(at.stage, 0.5, stages) : day });
          e.scene.render(renderer); drawn = key;
        } catch (error) { e.error = error; cast.fail(at.scene); ready = false; }
      }
    }
    // Dopo qualche secondo senza disegnare il browser impiega circa un secondo a riaccendere la scheda grafica,
    // e lo scroll si blocca: dove non c'è scena si fa un disegno vuoto a ogni fotogramma
    // (ogni 250 ms non basta, provato). Quando tutte le tappe avranno la loro scena non servirà quasi mai.
    if (!ready && !lost) renderer.clear();
    if (e?.state === 'failed' && !failed.has(at.scene)) { failed.add(at.scene); if (e.error) console.warn(`Scena ${at.scene} non disponibile`, e.error); onFail('load', at.scene); }

    // cover: velo dell'attesa. Pieno subito se la scena non c'è, poi si scioglie in mezzo secondo.
    const settled = lost || ready || e?.state === 'failed';
    // Se la scena nuova è già sveglia si passa subito: coprirla con l'immagine ferma sembrerebbe un blocco.
    if (!settled) cover = 1; else cover = Math.max(0, cover - dt / 0.5);
    if (lifting && ready) cover = 0;   // si scioglie già l'apertura: una seconda dissolvenza sotto sarebbe un'attesa in più
    if (settled) shown = at.scene;
    if (ready && cover === 0 && !reduced) quality.frame(ms); else quality.pause();

    const still = stillOf(at.scene, at.stage), sky = `linear-gradient(${css(day.haze)}, ${css(day.veil)} 62%, ${css(day.shade)})`;
    set(canvas, 'visibility', ready ? 'visible' : 'hidden');
    // con l'immagine ferma già arrivata l'attesa non si vede: il 3D le compare sopra piano
    const poster = (ready && cover === 0) || stillReady(still);   // a 3D già in vista non serve scaricarla
    if (!ready || cover > 0) { showStill(still); if (!inView) set(back, 'backgroundImage', sky); }   // sotto l'immagine il cielo non si vede: non si ridipinge
    if (near) stillReady(stillOf(near, stages[stages.findIndex((s) => s.id === at.stage) + (near === at.next ? 1 : -1)]?.id));   // la prossima si prepara già ora
    set(back, 'visibility', ready && cover === 0 ? 'hidden' : 'visible');            // dietro al 3D non si vede: non si compone
    set(canvas, 'opacity', String(+(poster ? 1 - cover : 1).toFixed(3)));
    set(veil, 'backgroundColor', css(day.veil)); set(veil, 'opacity', String(+Math.max(at.veil, poster ? 0 : cover).toFixed(3)));
    // il colore dell'ombra cambia a passi piccolissimi, non a ogni fotogramma: ogni volta il browser ridipinge tutto lo schermo
    const shade = css(day.shade); if (!tint || apart(shade, tint) > 5) { tint = shade; root.style.setProperty('--shade', shade); bar?.style.setProperty('--shade', shade); }   // anche il menu prende l'ombra dell'ora
    fadeTexts(layout);
    root.toggleAttribute('data-full', full.has(at.stage)); root.toggleAttribute('data-wide', wide.has(at.stage)); root.toggleAttribute('data-high', high.has(at.stage)); root.toggleAttribute('data-side', side.has(at.stage));
  }

  // I testi entrano ed escono con lo scorrimento, così due tappe non si sovrappongono mai.
  const bodies = stages.map((s) => document.getElementById(s.id)?.querySelector('.chapter-body')).filter(Boolean);
  function fadeTexts({ vh }) {
    const rects = bodies.map((b) => b.getBoundingClientRect());
    bodies.forEach((b, i) => {
      const enter = rects[i].top / vh, exit = 1 - rects[i].bottom / vh;
      set(b, 'opacity', String(+Math.max(0, Math.min(1, (0.62 - enter) / 0.3, (0.5 - exit) / 0.3)).toFixed(3)));
    });
  }

  const loop = (now) => { raf = requestAnimationFrame(loop); frame(now); };
  const start = () => { cancelAnimationFrame(raf); last = 0; if (!manual && !document.hidden) raf = requestAnimationFrame(loop); };
  // un testo più alto dello schermo si ferma solo quando se ne vede la fine
  // e se il testo riempie lo schermo (telefono) l'ombra diventa uniforme
  const full = new Set(), wide = new Set(), side = new Set(), mark = (set, on, b) => (on ? set.add(b.parentElement.id) : set.delete(b.parentElement.id));
  const high = new Set(bodies.filter((b) => b.querySelector('.touch')).map((b) => b.parentElement.id));
  const refresh = () => {
    stale = true; full.clear();
    const big = parseFloat(getComputedStyle(document.documentElement).fontSize) > 21;   // testo ingrandito da chi legge: copre più immagine
    // wide: elenco a tutta larghezza; side: testi di lato, con stampe, pile o passaporto accanto
    bodies.forEach((b) => { mark(wide, b.querySelector('.steps:not(.walk), .tech'), b); mark(side, b.querySelector('.projects, .certs, .walk'), b); b.style.setProperty('--tall', `${b.offsetHeight}px`); if ((big && (side.has(b.parentElement.id) || b.querySelector('.gear'))) || (wide.has(b.parentElement.id) || (calm.matches && b.querySelector('.walk'))) && b.firstElementChild.offsetTop < window.innerHeight * 0.3) full.add(b.parentElement.id); });
  };
  const events = new AbortController(), on = (target, type, fn, o = {}) => target.addEventListener(type, fn, { signal: events.signal, ...o });
  on(window, 'resize', refresh);
  on(document, 'visibilitychange', start);
  on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') aim.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2); }, { passive: true });
  // un tocco fuori da link e pulsanti arriva alla scena (l'acqua del lago risponde). Col dito conta solo se non si sta scorrendo.
  let finger = null;
  const tap = (e) => { const s = cast.get(shown); if (s?.state === 'ready' && !e.target.closest?.('a, button')) s.scene.tap?.((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2); };
  on(window, 'pointerdown', (e) => { if (e.pointerType === 'touch') finger = [e.clientX, e.clientY]; else tap(e); }, { passive: true });
  on(window, 'pointerup', (e) => { if (finger && Math.hypot(e.clientX - finger[0], e.clientY - finger[1]) < 10) tap(e); finger = null; }, { passive: true });
  on(window, 'pointercancel', () => { finger = null; }, { passive: true });
  on(canvas, 'webglcontextlost', (e) => { e.preventDefault(); lost = true; cast.clear(); cast.spare(); onFail('lost', undefined); });
  on(canvas, 'webglcontextrestored', () => { lost = false; cover = 1; stale = true; });
  const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(refresh);
  const swap = new MutationObserver(refresh);   // la salita passa dall'elenco ai sassi quando la scena è pronta
  bodies.forEach((b) => { watch?.observe(b); swap.observe(b, { childList: true }); });
  refresh(); start();

  return {
    frame,
    get state() { return { dpr: ratio, shown, lost }; },
    dispose() { cancelAnimationFrame(raf); events.abort(); watch?.disconnect(); swap.disconnect(); cast.clear(); bodies.forEach((b) => { b.style.opacity = ''; b.style.removeProperty('--tall'); }); renderer.dispose(); },
  };
}
