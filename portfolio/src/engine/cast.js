// Le scene vive. Con abbastanza memoria (all) si preparano tutte e restano sveglie: nessun passaggio deve ricaricare.
// Altrimenti solo quella in vista e una vicina.
// Chi ha sleep() libera solo il pesante (immagini) e resta pronta: ricrearla bloccherebbe la pagina.
export function createCast({ scenes, ctx, delay = 120, all = null }) {
  const live = new Map(), resting = new Map();
  let current = null, since = 0, roomy = !!all;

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
    // free: chi legge è fermo e la scena in vista è pronta, si può pensare alle altre
    want(name, near, now, free = false) {
      if (name !== current) { current = name; since = now; }
      if (roomy) {   // prima quella in vista, poi tutte le altre
        if (!live.has(name)) open(name);
        else if (free) all.forEach((n) => { if (!live.has(n)) open(n); });
        return;
      }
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
    // la scheda grafica si è arresa: da qui in poi si tiene in memoria il minimo
    spare() { roomy = false; },
    clear() { live.forEach((e) => { e.final = true; }); [...live.keys()].forEach(drop); resting.forEach((s) => s.dispose()); resting.clear(); },
  };
}
