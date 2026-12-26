import * as THREE from 'three';

// Una superficie a griglia divisa in fasce sotto i 65 536 punti. Oltre quel numero alcune versioni di WebKit (Safari)
// sbagliano a contare e ne disegnano solo una parte: l'alba restava nera per metà. E gli indici pesano la metà.
// data = { nome: [Float32Array, misure per punto] }, punti riga per riga; flip gira il verso dei triangoli.
export function gridBands(data, cols, rows, { flip = false, limit = 65536 } = {}) {
  const tall = Math.floor(limit / cols) - 1, out = [];
  for (let from = 0; from < rows - 1; from += tall) {
    const n = Math.min(tall, rows - 1 - from), g = new THREE.BufferGeometry(), ix = new Uint16Array(n * (cols - 1) * 6);
    for (const [name, [array, size]] of Object.entries(data)) g.setAttribute(name, new THREE.BufferAttribute(array.slice(from * cols * size, (from + n + 1) * cols * size), size));
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      ix[q++] = a; ix[q++] = flip ? b : c; ix[q++] = flip ? c : b; ix[q++] = b; ix[q++] = flip ? d : c; ix[q++] = flip ? c : d;
    }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); out.push(g);
  }
  return out;
}
