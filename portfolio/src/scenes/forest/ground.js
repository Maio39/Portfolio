// I calcoli lunghi del terreno del bosco: solo numeri, così possono girare nel processo a parte.
import * as THREE from 'three';
import { PATHW, base, dice, hash, path } from './place';

const { lerp } = THREE.MathUtils, still = async () => {};
// altezze di un'immagine, da leggere punto per punto
export function sampler(raw) {
  const { data: d, width: W, height: H } = raw, at = (i, j) => d[((j % H) + H) % H * W + ((i % W) + W) % W] / 255;
  return Object.assign((u, v) => {
    const x = u * W - 0.5, y = v * H - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, k = y - j;
    return lerp(lerp(at(i, j), at(i + 1, j), f), lerp(at(i, j + 1), at(i + 1, j + 1), f), k);
  }, { raw });
}
export const groundOf = (mud, litter) => (x, d) => { const w = PATHW(x, d); return base(x, d) + w * (mud(x / 2.35, d / 2.35) - 0.5) * 0.03 + (1 - w) * (litter(x / 1.7, d / 1.7) - 0.4) * 0.05; };
const from = ({ mud, litter }) => groundOf(sampler(mud), sampler(litter));

const ROWS = 90, D0 = 0.3, wide = (small) => (small ? 90 : 150);
// gli stessi triangoli per ogni striscia: fitti, radi, radissimi
export const groundIndex = (small) => { const NX = wide(small); return [1, 2, 5].map((s) => {
  const ix = [];
  for (let j = 0; j < ROWS; j += s) for (let i = 0; i < NX; i += s) { const a = j * (NX + 1) + i, b = a + s * (NX + 1); ix.push(a, a + s, b, a + s, b + s, b); }
  return new Uint16Array(ix);
}); };

export async function earth({ small, relief }, pause = still) {
  const ground = from(relief), NX = wide(small), STEP = small ? 0.05 : 0.032, count = Math.ceil(44 / (ROWS * STEP)), rows = count * ROWS + 1, W = NX + 3, A = new Float32Array(W * (rows + 2) * 5), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  const side = (i) => { const u = (i / NX) * 2 - 1; return Math.sign(u) * (1.6 * Math.abs(u) + 1.8 * Math.abs(u) ** 3); };
  for (let j = -1; j <= rows; j++) {
    if (j % 3 === 0) await pause();
    const d = D0 + j * STEP, c = path(d);
    for (let i = -1; i <= NX + 1; i++) { const x = c + side(i), k = ((j + 1) * W + i + 1) * 5; A[k] = x; A[k + 1] = ground(x, d); A[k + 2] = -d; A[k + 3] = PATHW(x, d); }
  }
  const strips = [];
  for (let c = 0; c < count; c++) {
    await pause();
    const n = (ROWS + 1) * (NX + 1) * 3, position = new Float32Array(n), normal = new Float32Array(n), color = new Float32Array(n); let q = 0;
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= NX; i++, q += 3) {
      const k = ((c * ROWS + j + 1) * W + i + 1) * 5, l = k - 5, r = k + 5, u = k - W * 5, v = k + W * 5;
      position.set([A[k], A[k + 1], A[k + 2]], q);
      a3.set(A[r] - A[l], A[r + 1] - A[l + 1], 0).cross(b3.set(A[v] - A[u], A[v + 1] - A[u + 1], A[v + 2] - A[u + 2])).normalize();
      normal.set([a3.x, a3.y, a3.z], q); color.set([A[k + 3], 1, 0], q);
    }
    strips.push({ position, normal, color });
  }
  // ai lati e in fondo
  const P = [], K = [], ix = [], nx = 150, nd = 170;
  for (let j = 0; j <= nd; j++) {
    if (j % 3 === 0) await pause();
    const d = 0.3 + 95 * (j / nd) ** 1.35;
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * 2 - 1, x = path(Math.min(d, 60)) + Math.sign(u) * (2.2 * Math.abs(u) + 46 * Math.abs(u) ** 2.6), e = Math.abs(x - path(d)), hid = d < 43 && e < 3.0;
      P.push(x, base(x, d) - (hid ? 0.12 : 0.004), -d); K.push(PATHW(x, d), 1, 0);
      if (i < nx && j < nd) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  }
  await pause();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1)); g.computeVertexNormals();
  return { strips, sides: { position: g.attributes.position.array, normal: g.attributes.normal.array, color: new Float32Array(K), index: g.index.array }, start: D0, long: ROWS * STEP };
}

// Dove cresce il muschio vicino al sentiero: posizioni già pronte, metro per metro.
export async function moss({ small, relief, seed }, pause = still) {
  const ground = from(relief), { rnd, rr } = dice(seed), out = [], N = small ? 200 : 460, M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  const place = (x, y, d, rx, ry, rz, s) => M4.compose(P3.set(x, y, -d), QT.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S3.set(s, s, s)).toArray();
  const wr = (i) => ((i + 128) & 255) - 128, wnoise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    const h = (a, b) => hash(wr(a), wr(b)); return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g);
  };
  const g2 = (x, z) => { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * wnoise(x, z); [x, z] = [1.6 * x - 1.2 * z + 3.1, 1.2 * x + 1.6 * z + 3.1]; a *= 0.5; } return s; };
  for (let c = 1; c < 36; c++) for (const mid of [-2.1, -0.9, 0.9, 2.1]) {
    await pause();
    const L = [[], [], [], [], [], []]; let n = 0;
    for (let i = 0; i < 4000 && n < N; i++) {
      const d = c + rnd(), x = path(d) + mid + rr(-0.6, 0.6);
      if (PATHW(x, d) > 0.35 || g2(x * 0.85 + 4, -d * 0.85 + 4) < 0.53) continue;
      n++; L[Math.floor(rnd() * 6)].push(place(x, ground(x, d) - 0.003, d, rr(-0.4, 0.4), rnd() * 6.28, rr(-0.4, 0.4), rr(1.0, 2.1)));
    }
    L.forEach((l, kind) => { if (l.length) out.push({ kind, at: new Float32Array(l.flat()), count: l.length, c, x: path(c + 0.5) + mid }); });
  }
  return out;
}

// Quanta luce arriva a terra dove la toccano tronchi, sassi e felci. blobs = [x, d, raggio, forza]
export async function contact({ blobs, points }, pause = still) {
  const bin = {}, out = []; blobs.forEach((b) => { for (let i = Math.floor(b[1] - b[2] * 2.4); i <= b[1] + b[2] * 2.4; i++) (bin[i] ??= []).push(b); });
  for (const p of points) {
    const dim = new Float32Array(p.length / 3);
    for (let i = 0; i < dim.length; i++) {
      if (i % 1500 === 0) await pause();
      const x = p[i * 3], d = -p[i * 3 + 2]; let a = 1;
      for (const [bx, bd, r, k] of bin[Math.floor(d)] ?? []) { const e = (x - bx) ** 2 + (d - bd) ** 2; if (e < r * r * 5.7) a *= 1 - k * Math.exp(-e / (r * r) * 0.9); }
      dim[i] = a;
    }
    out.push(dim);
  }
  return out;
}
