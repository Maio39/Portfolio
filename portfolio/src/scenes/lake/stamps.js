// Il passaporto aperto: due pagine con la filigrana e un timbro per ogni certificazione. Disegnato qui, niente da scaricare.
// at: centro del timbro sulla doppia pagina, da -1 a 1; size: mezza larghezza, stessa misura.
export const STAMPS = [
  { id: 'cyberops', at: [-0.5, 0.42], size: 0.36, turn: -0.13, ink: '#1f3f8f', shape: 'round', lines: ['CYBEROPS', 'ASSOCIATE'], by: 'CISCO' },
  { id: 'deep', at: [-0.47, -0.46], size: 0.39, turn: 0.07, ink: '#a3221c', shape: 'box', lines: ['DEEP CYBERSECURITY', 'BOOTCAMP'], by: 'TALENT GARDEN' },
  { id: 'ccna', at: [0.5, 0.06], size: 0.41, turn: 0.1, ink: '#1c6a4a', shape: 'oval', lines: ['CCNA', 'INTRODUCTION', 'TO NETWORKS'], by: 'CISCO' },
];
const FONT = '"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", Arial, sans-serif';

// Un pezzo per volta (generatore): tutto insieme fermerebbe la pagina un decimo di secondo. Alla fine restituisce il disegno.
export function* drawPages(width = 2048, height = 1436) {
  const canvas = document.createElement('canvas'), c = canvas.getContext?.('2d'); if (!c) return null;
  canvas.width = width; canvas.height = height; const W = width / 2, H = height / 2;
  c.fillStyle = '#efe6d2'; c.fillRect(0, 0, width, height);
  // filigrana: onde sottili che si incrociano, come sulle pagine dei visti
  c.lineWidth = 1.6;
  [['#c98f7a', 0, 0.30], ['#7f9fae', 1.6, 0.28], ['#b9a56e', 3.1, 0.24]].forEach(([color, o, alpha]) => {
    c.strokeStyle = color; c.globalAlpha = alpha;
    for (let k = -4; k < 58; k++) { c.beginPath(); for (let x = 0; x <= width; x += 12) { const u = (x % W) / W, y = k * 27 + Math.sin(u * 6.28 + o + k * 0.12) * 34 + Math.sin(u * 18.85 + o * 2) * 9; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  });
  yield;
  // un aereo di carta in trasparenza su ogni pagina
  c.globalAlpha = 0.13; c.fillStyle = '#6a4a35';
  [W / 2, W * 1.5].forEach((x) => { const s = 260; c.beginPath(); c.moveTo(x + s, H - s * 0.75); c.lineTo(x - s, H - s * 0.1); c.lineTo(x - s * 0.35, H + s * 0.15); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x + s, H - s * 0.75); c.lineTo(x - s * 0.22, H + s * 0.2); c.lineTo(x + s * 0.2, H + s * 0.62); c.closePath(); c.fill(); });
  c.globalAlpha = 0.62; c.fillStyle = '#5b4a3a'; c.font = `600 30px ${FONT}`; c.textAlign = 'left'; c.fillText('12', 54, height - 48); c.textAlign = 'right'; c.fillText('13', width - 54, height - 48);
  for (const [i, s] of STAMPS.entries()) { yield; c.globalAlpha = 0.62; stamp(c, s, W + s.at[0] * W, H - s.at[1] * H, s.size * W, i); }
  yield;
  // la piega al centro
  const g = c.createLinearGradient(W - 130, 0, W + 130, 0); g.addColorStop(0, '#5a402800'); g.addColorStop(0.47, '#5a402866'); g.addColorStop(0.5, '#2a1a0ecc'); g.addColorStop(0.53, '#5a402866'); g.addColorStop(1, '#5a402800');
  c.globalAlpha = 1; c.fillStyle = g; c.fillRect(W - 130, 0, 260, height);
  return canvas;
}

function stamp(page, { shape, ink, lines, by, turn }, x, y, r, seed) {
  const pad = document.createElement('canvas'); pad.width = pad.height = Math.ceil(r * 2.3); const c = pad.getContext('2d'), m = pad.width / 2;
  c.translate(m, m); c.strokeStyle = c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
  const tall = { round: 1, oval: 0.72, box: 0.6 }[shape], ring = (k, w) => { c.lineWidth = w; c.beginPath(); if (shape === 'box') c.roundRect(-r * k, -r * tall * k, r * 2 * k, r * 2 * tall * k, r * 0.08); else c.ellipse(0, 0, r * k, r * tall * k, 0, 0, 7); c.stroke(); };
  const text = (s, yy, size, room, weight = 700) => { c.font = `${weight} ${size}px ${FONT}`; const w = c.measureText(s).width; if (w > room) c.font = `${weight} ${size * room / w}px ${FONT}`; c.fillText(s, 0, yy); };
  ring(0.97, r * 0.035); ring(0.89, r * 0.012);
  if (shape === 'round') {
    // il nome gira lungo il bordo
    c.font = `700 ${r * 0.17}px ${FONT}`; [[by, -Math.PI / 2, 1], ['★★★', Math.PI / 2, -1]].forEach(([s, mid, way]) => [...s].forEach((ch, i) => { const a = mid + way * (i - (s.length - 1) / 2) * 0.2; c.save(); c.rotate(a); c.translate(r * 0.76, 0); c.rotate(way * Math.PI / 2); c.fillText(ch, 0, 0); c.restore(); }));
    ring(0.62, r * 0.012); text(lines[0], -r * 0.12, r * 0.27, r * 1.08); text(lines[1], r * 0.15, r * 0.2, r * 1.0);
  } else if (shape === 'box') {
    text(by, -r * 0.38, r * 0.17, r * 1.5, 600); c.fillRect(-r * 0.82, -r * 0.24, r * 1.64, r * 0.012); text(lines[0], -r * 0.04, r * 0.24, r * 1.62); text(lines[1], r * 0.2, r * 0.2, r * 1.4); text('★  ★  ★', r * 0.42, r * 0.11, r);
  } else { text(by, -r * 0.44, r * 0.14, r, 600); text(lines[0], -r * 0.17, r * 0.4, r * 1.3); text(lines[1], r * 0.13, r * 0.17, r * 1.4); text(lines[2], r * 0.31, r * 0.17, r * 1.2); }
  // l'inchiostro non prende dappertutto
  c.globalCompositeOperation = 'destination-out'; let q = 91 + seed * 37; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * r, s = r * (0.05 + rnd() * 0.16), px = Math.cos(a) * d, py = Math.sin(a) * d, g = c.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, `rgba(0,0,0,${0.1 + rnd() * 0.3})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2); }
  page.save(); page.globalAlpha = 0.9; page.globalCompositeOperation = 'multiply'; page.translate(x, y); page.rotate(-turn); page.drawImage(pad, -m, -m); page.restore();
}
