import { decode } from './decode';
// I file si scaricano insieme, ma si aprono uno per volta: tutti insieme occuperebbero troppa memoria.
let turn = Promise.resolve();
self.onmessage = async ({ data: { id, url, how } }) => {
  try {
    const r = await fetch(url); if (!r.ok) { self.postMessage({ id, missing: `${url}: ${r.status}` }); return; }
    const blob = await r.blob(), mine = turn.then(() => decode(blob, how)); turn = mine.catch(() => {});
    const out = await mine; self.postMessage({ id, out }, [out.data.buffer]);
  } catch { self.postMessage({ id }); }
};
