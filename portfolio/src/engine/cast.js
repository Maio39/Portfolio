// Le scene vive: quella in vista e al massimo una vicina. Le altre liberano la memoria.
export function createCast({ scenes, ctx, delay = 120 }) {
  const live = new Map();
  let current = null, since = 0;

  const drop = (name) => {
    const e = live.get(name); if (!e) return;
    live.delete(name); e.gone = true;
    if (e.state !== 'loading') e.scene?.dispose();   // se sta ancora caricando si libera appena finisce
  };
  const open = (name) => {
    const e = { state: 'loading', scene: null, gone: false }; live.set(name, e);
    if (!scenes[name]) { e.state = 'failed'; return; }
    const done = (state) => { if (state === 'failed' || e.gone) { e.scene?.dispose(); e.scene = null; } e.state = state; };
    Promise.resolve().then(() => scenes[name].open())
      .then((m) => { if (e.gone) return undefined; e.scene = m.create(ctx); return e.scene.load(); })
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
    clear() { [...live.keys()].forEach(drop); },
  };
}
