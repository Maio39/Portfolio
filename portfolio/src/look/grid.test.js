import { gridBands } from './grid';

test('le fasce coprono tutta la griglia, restano sotto il limite e usano indici corti', () => {
  const cols = 385, rows = 217, P = new Float32Array(cols * rows * 3); for (let k = 0; k < cols * rows; k++) P.set([k % cols, 0, Math.floor(k / cols)], k * 3);
  for (const flip of [false, true]) {
    const bands = gridBands({ position: [P, 3] }, cols, rows, { flip }); let area = 0; const signs = new Set();
    for (const g of bands) {
      const q = g.attributes.position, x = g.index.array; expect(q.count).toBeLessThanOrEqual(65536); expect(x).toBeInstanceOf(Uint16Array);
      for (let i = 0; i < x.length; i += 3) { const [a, b, c] = [x[i], x[i + 1], x[i + 2]], s = (q.getX(b) - q.getX(a)) * (q.getZ(c) - q.getZ(a)) - (q.getX(c) - q.getX(a)) * (q.getZ(b) - q.getZ(a)); area += Math.abs(s) / 2; signs.add(Math.sign(s)); }
    }
    expect(bands).toHaveLength(2); expect(area).toBe((cols - 1) * (rows - 1)); expect([...signs]).toEqual([flip ? 1 : -1]);
  }
});
