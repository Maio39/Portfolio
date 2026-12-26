import { deflateSync } from 'node:zlib';
import { contrast, decodePng, hueGap, inThreadRange, meanColor, textContrast, threadHue } from './look-measure.mjs';

const image = (w, h, at) => { const data = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(at(x, y), (y * w + x) * 3); return { width: w, height: h, data }; };
const png = ({ width, height, data }, filter) => {
  const rows = Buffer.alloc((width * 3 + 1) * height), px = (x, y) => (x < 0 || y < 0 ? 0 : data[y * width * 3 + x]);
  for (let y = 0; y < height; y++) { rows[y * (width * 3 + 1)] = filter; for (let x = 0; x < width * 3; x++) {
    const a = x < 3 ? 0 : px(x - 3, y), b = px(x, y - 1), c = x < 3 ? 0 : px(x - 3, y - 1), p = a + b - c, q = [a, b, c].reduce((m, v) => (Math.abs(p - v) < Math.abs(p - m) ? v : m));
    rows[y * (width * 3 + 1) + 1 + x] = px(x, y) - [0, a, b, (a + b) >> 1, q][filter];
  } }
  const chunk = (type, body) => { const n = Buffer.alloc(4); n.writeUInt32BE(body.length); return Buffer.concat([n, Buffer.from(type), body, Buffer.alloc(4)]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
};

test.each([0, 1, 2, 3, 4])('legge le immagini del browser, filtro %i', (f) => {
  const i = image(7, 5, (x, y) => [x * 30, y * 50, (x * y * 13) % 256]); expect([...decodePng(png(i, f)).data]).toEqual([...i.data]);
});
test('il contrasto è quello delle regole di accessibilità', () => {
  expect(contrast([255, 255, 255], [0, 0, 0])).toBeCloseTo(21); expect(contrast([118, 118, 118], [255, 255, 255])).toBeCloseTo(4.54, 1);
});
test('la tinta del filo si legge solo dove il filo c’è', () => {
  const without = image(40, 40, () => [90, 140, 60]), on = (c) => image(40, 40, (x, y) => (y > 18 && y < 23 ? c : [90, 140, 60]));
  const red = threadHue([[on([179, 18, 14]), without]]); expect(red.pixels).toBe(160); expect(hueGap(red.hue, 1.5)).toBeLessThan(1); expect(inThreadRange(red.hue)).toBe(true);
  expect(inThreadRange(threadHue([[on([200, 110, 20]), without]]).hue)).toBe(false);
  expect(threadHue([[without, without]]).pixels).toBe(0);
});
test('i limiti della tinta passano per lo zero', () => { expect([350, 0, 12].every(inThreadRange)).toBe(true); expect([349, 13, 180].some(inThreadRange)).toBe(false); });
test('la media dei colori', () => expect(meanColor(image(2, 1, (x) => (x ? [10, 20, 30] : [30, 40, 50])))).toEqual([20, 30, 40]));
test('una macchia chiara sotto una parola abbassa il contrasto anche se il resto è scuro', () => {
  const box = { x: 0, y: 0, w: 100, h: 20, color: [255, 253, 243], alpha: 1 };
  expect(textContrast(image(100, 20, () => [20, 20, 20]), box)).toBeGreaterThan(15); expect(textContrast(image(100, 20, (x) => (x > 85 ? [230, 220, 180] : [20, 20, 20])), box)).toBeLessThan(2);
  expect(textContrast(image(100, 20, () => [20, 20, 20]), { ...box, alpha: 0.3 })).toBeLessThan(4.5);
});
