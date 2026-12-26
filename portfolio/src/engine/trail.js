// I sassi delle tecnologie lungo la salita. La scena dice dove si vedono sullo schermo, la pagina ci appoggia i nomi;
// toccare un nome o un sasso è la stessa cosa. marks è null finché la scena 3D non c'è: allora la pagina mostra un elenco.
export const TRAIL_END = 0.94;              // l'ultimo sasso si legge prima che il velo copra la scena
let marks = null; const placed = new Set(), moved = new Set(), picked = new Set();
const join = (set) => (fn) => { set.add(fn); return () => set.delete(fn); };
export const trail = {
  get marks() { return marks; }, get placed() { return marks !== null; },
  publish(next) { const was = marks !== null; marks = next; if (was !== (next !== null)) placed.forEach((fn) => fn()); if (next) moved.forEach((fn) => fn(next)); },
  pick(i) { picked.forEach((fn) => fn(i)); },
  onPlaced: join(placed), onMove: join(moved), onPick: join(picked),
};
