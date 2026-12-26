// I sassi posati da chi guarda: cadono sulla pila, rimbalzano appena e si fermano in equilibrio.
import * as THREE from 'three';
import { MAX_PEBBLES } from '../../engine/cairns';
import { rock, stoneMaterial } from '../../look/stone';
import { dice } from '../forest/place';

const SIZES = [0.062, 0.047, 0.034], COLORS = ['#a39888', '#7d7469', '#b9ad9b'], FALL = 0.42, G = 6.5;
// altezza sopra il punto d'appoggio dopo t secondi: caduta, poi due rimbalzi sempre più bassi
const LAND = Math.sqrt((2 * FALL) / G);
export function drop(t) {
  if (t < LAND) return FALL - (G * t * t) / 2;
  let at = t - LAND, v = G * LAND * 0.26; for (let i = 0; i < 2; i++) { const long = (2 * v) / G; if (at < long) return v * at - (G * at * at) / 2; at -= long; v *= 0.35; } return 0;
}

// stones: le pietre della pila, dal basso. uniforms: gli stessi della pila, così le ombre tornano.
export function createPebbles({ stones, uniforms, seed }) {
  const { rr } = dice(seed), last = stones.at(-1), P = last.geometry.attributes.position, v = new THREE.Vector3(); let y = -9;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(last.matrixWorld); if (Math.hypot(v.x - last.position.x, v.z - last.position.z) < 0.03) y = Math.max(y, v.y); }
  const list = SIZES.slice(0, MAX_PEBBLES).map((s, i) => {
    const o = new THREE.Mesh(rock(seed + i * 2.3, 0.25, 0.08, 12), stoneMaterial(uniforms, { color: COLORS[(i + seed) % 3], look: [1.7, 0.9, 30 + i, 0] })), h = s * 0.55;
    o.scale.set(s, h, s * 0.86); o.rotation.set(rr(-0.05, 0.05), rr(0, 6), rr(-0.05, 0.05)); y += h * 0.9; o.position.set(last.position.x + rr(-0.008, 0.008), y, last.position.z + rr(-0.006, 0.006)); y += h * 0.86;
    o.frustumCulled = false; return { o, y: o.position.y, tilt: o.rotation.z, at: null };
  });
  const rest = stones.map((o) => [o.position.x, o.rotation.z]), foot = stones[0].position.y; let shook = -9;
  return {
    objects: list.map((q) => q.o), top: () => y,
    shake(time) { shook = time; },
    // count sassi posati; quelli nuovi cadono, gli altri stanno fermi
    update(count, time, reduced) {
      list.forEach((q, i) => {
        const on = i < count; if (!on) { q.o.visible = false; q.at = null; return; }
        if (q.at === null) q.at = reduced ? -9 : time; q.o.visible = true; const t = Math.max(0, time - q.at), h = reduced ? 0 : drop(t);
        if (h === 0 && t > LAND && !q.hit) { q.hit = true; if (!reduced && t < 2) shook = time; } if (t < LAND) q.hit = false;
        q.o.position.y = q.y + h; q.o.rotation.z = q.tilt + h * 1.6;
      });
      // un colpetto: la pila oscilla appena, di più in alto, e torna ferma
      const a = time - shook, wave = reduced || a > 1.6 || a < 0 ? 0 : Math.sin(a * 15) * Math.exp(-a * 3.4) * 0.011;
      stones.forEach((o, i) => { if (i) { o.position.x = rest[i][0] + wave * (o.position.y - foot); o.rotation.z = rest[i][1] - wave; } });
      list.forEach((q) => { q.o.position.x = last.position.x; });
    },
    dispose() { list.forEach(({ o }) => { o.geometry.dispose(); o.material.dispose(); }); },
  };
}
