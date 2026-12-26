// Quale stampa si sta guardando da vicino (indice, oppure null). La cambiano i pulsanti della pagina e il tocco sulla scena.
let value = null; const heard = new Set();
export const focus = {
  get value() { return value; },
  set(next) { if (next !== value) { value = next; heard.forEach((fn) => fn(value)); } },
  subscribe(fn) { heard.add(fn); return () => heard.delete(fn); },
};
