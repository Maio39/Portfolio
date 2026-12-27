// Limiti decisi nel piano, in MB scaricati davvero. Il primo è salito il 27/12/2026 (era 3 e 2): durante l'apertura si scaricano tutte le scene.
export const LIMITS = { computer: { first: 12, all: 30 }, telefono: { first: 4, all: 15 } };
export const verdict = (device, bytes) => Object.entries(LIMITS[device]).map(([k, max]) => { const mb = bytes[k] / 1e6; return { what: k === 'first' ? 'prima schermata' : 'viaggio intero', mb: +mb.toFixed(2), max, ok: mb <= max }; });
