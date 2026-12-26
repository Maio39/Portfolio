// Limiti decisi nel piano, in MB scaricati davvero.
export const LIMITS = { computer: { first: 3, all: 30 }, telefono: { first: 2, all: 15 } };
export const verdict = (device, bytes) => Object.entries(LIMITS[device]).map(([k, max]) => { const mb = bytes[k] / 1e6; return { what: k === 'first' ? 'prima schermata' : 'viaggio intero', mb: +mb.toFixed(2), max, ok: mb <= max }; });
