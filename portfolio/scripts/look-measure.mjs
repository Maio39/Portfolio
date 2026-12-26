// I misuratori della coerenza: lavorano solo su immagini { width, height, data: RGB }.
import { inflateSync } from 'node:zlib';

export const LIMITS = { hue: [350, 12], jump: 3, contrast: 4.5 };

// PNG del browser (8 bit, con o senza trasparenza) => punti RGB
export function decodePng(file) {
  let width = 0, height = 0, channels = 3; const parts = [];
  for (let p = 8; p < file.length;) {
    const n = file.readUInt32BE(p), type = file.toString('latin1', p + 4, p + 8), body = file.subarray(p + 8, p + 8 + n); p += n + 12;
    if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); channels = { 2: 3, 6: 4 }[body[9]]; if (body[8] !== 8 || !channels || body[12]) throw new Error('formato PNG non previsto'); }
    if (type === 'IDAT') parts.push(body);
  }
  const raw = inflateSync(Buffer.concat(parts)), line = width * channels, data = new Uint8Array(width * height * 3); let up = new Uint8Array(line);
  for (let y = 0; y < height; y++) {
    const at = y * (line + 1), filter = raw[at], row = new Uint8Array(line);
    for (let x = 0; x < line; x++) {
      const a = x < channels ? 0 : row[x - channels], b = up[x], c = x < channels ? 0 : up[x - channels]; let guess = 0;
      if (filter === 1) guess = a; else if (filter === 2) guess = b; else if (filter === 3) guess = (a + b) >> 1;
      else if (filter === 4) { const p = a + b - c, da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c); guess = da <= db && da <= dc ? a : db <= dc ? b : c; }
      row[x] = raw[at + 1 + x] + guess;
    }
    for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) data[(y * width + x) * 3 + k] = row[x * channels + k];
    up = row;
  }
  return { width, height, data };
}

export const meanColor = ({ data }) => { const s = [0, 0, 0]; for (let i = 0; i < data.length; i += 3) { s[0] += data[i]; s[1] += data[i + 1]; s[2] += data[i + 2]; } return s.map((v) => v / (data.length / 3)); };
export const jump = (a, b) => { const p = meanColor(a), q = meanColor(b); return Math.max(...p.map((v, k) => Math.abs(v - q[k]))); };

export const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
export const inThreadRange = (h) => h >= LIMITS.hue[0] || h <= LIMITS.hue[1];

// Coppie di immagini uguali, con e senza filo: il filo è ciò che cambia. Le sfumature dei bordi e il riflesso
// nell'acqua cambiano poco e restano fuori: conta il filo pieno.
export function threadHue(pairs) {
  let sin = 0, cos = 0, pixels = 0; const each = [];
  for (const [a, b] of pairs) {
    const diff = new Uint8Array(a.data.length / 3), seen = new Uint32Array(256); let n = 0;
    for (let i = 0; i < diff.length; i++) { const j = i * 3, d = Math.max(Math.abs(a.data[j] - b.data[j]), Math.abs(a.data[j + 1] - b.data[j + 1]), Math.abs(a.data[j + 2] - b.data[j + 2])); diff[i] = d; if (d > 24) { seen[d]++; n++; } }
    let top = 255; for (let left = n * 0.1; top > 24; top--) { left -= seen[top]; if (left <= 0) break; }
    let count = 0, s1 = 0, c1 = 0;
    for (let i = 0; n && i < diff.length; i++) {
      if (diff[i] <= Math.max(24, top * 0.6)) continue;
      // tinta pesata con la vivacità: un punto quasi grigio non ha una tinta affidabile
      const j = i * 3, x = a.data[j] - (a.data[j + 1] + a.data[j + 2]) / 2, y = (a.data[j + 1] - a.data[j + 2]) * 0.8660254; c1 += x; s1 += y; count++;
    }
    each.push({ pixels: count, hue: degrees(s1, c1) }); pixels += count; sin += s1; cos += c1;
  }
  return { pixels, hue: degrees(sin, cos), each };
}
const degrees = (s, c) => ((Math.atan2(s, c) * 180) / Math.PI + 360) % 360;

const light = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const LIGHT = Float64Array.from({ length: 256 }, (_, v) => light(v));
const luminance = ([r, g, b]) => 0.2126 * light(r) + 0.7152 * light(g) + 0.0722 * light(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
export const contrast = (a, b) => ratio(luminance(a), luminance(b));

// image: lo sfondo senza le lettere. Conta il punto peggiore, scartando il 3% più estremo (granelli isolati).
export function textContrast({ width, height, data }, { x, y, w, h, color, alpha }) {
  const x0 = Math.max(0, Math.floor(x)), x1 = Math.min(width, Math.ceil(x + w)), y0 = Math.max(0, Math.floor(y)), y1 = Math.min(height, Math.ceil(y + h)), solid = alpha > 0.99, L = luminance(color);
  const all = new Float32Array(Math.max(0, x1 - x0) * Math.max(0, y1 - y0)); let n = 0;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const k = (j * width + i) * 3, back = 0.2126 * LIGHT[data[k]] + 0.7152 * LIGHT[data[k + 1]] + 0.0722 * LIGHT[data[k + 2]];
    all[n++] = ratio(solid ? L : luminance(color.map((c, m) => c * alpha + data[k + m] * (1 - alpha))), back);
  }
  return all.length ? all.sort()[Math.floor(all.length * 0.03)] : null;
}
