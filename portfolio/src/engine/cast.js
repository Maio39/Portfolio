// Le scene vive: quella in vista e al massimo una vicina. Le altre liberano la memoria.
// Chi ha sleep() libera solo il pesante (immagini) e resta pronta: ricrearla bloccherebbe la pagina.
export function createCast({ scenes, ctx, delay = 120 }) {
  const live = new Map(), resting = new Map();
  let current = null, since = 0;

  const retire = (name, e) => {
    if (e.scene?.sleep && e.state !== 'failed' && !e.final) { e.scene.sleep(); resting.set(name, e.scene); } else e.scene?.dispose();
    e.scene = null;
  };
  const drop = (name) => {
    const e = live.get(name); if (!e) return;
    live.delete(name); e.gone = true;
    if (e.state !== 'loading') retire(name, e);      // se sta ancora caricando si libera appena finisce
  };
  const open = (name) => {
    const e = { state: 'loading', scene: null, gone: false }; live.set(name, e);
    if (!scenes[name]) { e.state = 'failed'; return; }
    const done = (state) => { e.state = state; if (state === 'failed' || e.gone) retire(name, e); };
    const rested = resting.get(name); resting.delete(name);
    Promise.resolve().then(() => rested || scenes[name].open())
      .then((m) => { if (e.gone && !rested) return undefined; e.scene = rested ?? m.create(ctx); return e.gone ? undefined : e.scene.load(); })
      .then(() => done('ready'), (error) => { e.error = error; done('failed'); });
  };

  return {
    get: (name) => live.get(name),
    want(name, near, now) {
      if (name !== current) { current = name; since = now; }
      if (!live.has(name)) {
        if (live.size && now - since < delay) return;
        [...live.keys()].forEach((k) => { if (k !== near) drop(k); });
        open(name);
      } else if (near && !live.has(near) && live.get(name).state !== 'loading') {
        [...live.keys()].forEach((k) => { if (k !== name) drop(k); });
        open(near);
      }
    },
    fail(name) { const e = live.get(name); if (e && e.state === 'ready') { e.scene?.dispose(); e.scene = null; e.state = 'failed'; } },
    each(fn) { live.forEach((e) => { if (e.state === 'ready') fn(e.scene); }); },
    clear() { live.forEach((e) => { e.final = true; }); [...live.keys()].forEach(drop); resting.forEach((s) => s.dispose()); resting.clear(); },
  };
}
