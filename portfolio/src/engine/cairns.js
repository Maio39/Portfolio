// I sassi che chi guarda ha posato su ogni pila. Li aggiungono il pulsante della pagina e il tocco sulla scena.
export const MAX_PEBBLES = 3;
let value = [0, 0, 0]; const heard = new Set();
export const cairns = {
  get value() { return value; },
  add(i) { if (!(value[i] < MAX_PEBBLES)) return false; value = value.map((n, k) => n + (k === i)); heard.forEach((fn) => fn()); return true; },
  clear() { value = [0, 0, 0]; heard.forEach((fn) => fn()); },
  subscribe(fn) { heard.add(fn); return () => heard.delete(fn); },
};
