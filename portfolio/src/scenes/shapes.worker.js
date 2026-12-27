import * as forest from './forest/ground';
import { terrain } from './ridge/land';
const TASKS = { ...forest, terrain };
const buffers = (x, out = new Set()) => { if (ArrayBuffer.isView(x)) out.add(x.buffer); else if (x && typeof x === 'object') Object.values(x).forEach((v) => buffers(v, out)); return out; };
self.onmessage = async ({ data: { id, task, args } }) => {
  try { const out = await TASKS[task](args); self.postMessage({ id, out }, [...buffers(out)]); } catch { self.postMessage({ id }); }
};
