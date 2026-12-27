// Un processo a parte a cui affidare un lavoro. Se manca o si rompe risponde {}: chi chiama fa da sé.
export function createHelper(open) {
  const waiting = new Map(); let worker, count = 0;
  const broken = () => { worker = null; waiting.forEach((done) => done({})); waiting.clear(); };
  return (job) => {
    if (worker === undefined) try { worker = open(); worker.onmessage = ({ data }) => { waiting.get(data.id)?.(data); waiting.delete(data.id); }; worker.onerror = broken; } catch { worker = null; }
    if (!worker) return Promise.resolve({});
    const id = ++count; return new Promise((done) => { waiting.set(id, done); worker.postMessage({ id, ...job }); });
  };
}
