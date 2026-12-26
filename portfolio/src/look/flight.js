import * as THREE from 'three';

const { clamp } = THREE.MathUtils;

// Una sola legge, quella approvata con l’alba: chi si allontana rimpicciolisce più in fretta della sola prospettiva.
export const scaleAt = (distance, near) => clamp((near / distance) ** 0.85, 0.2, 1.2);
// Mezzo spessore minimo perché il filo non si spezzi sullo schermo (0,6 pixel).
export const minWidth = (distance, fov, height) => (0.6 * distance * 2 * Math.tan((fov * Math.PI) / 360)) / height;

export const PLANE_SIZE = 0.235;            // apertura dell'aereo a distanza "near"
export const THREAD_RATIO = 0.036;          // spessore del filo rispetto all'aereo

// Il percorso comune di filo e aereo, percorso a velocità costante.
export function createRoute(points, steps = 900) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const list = curve.getSpacedPoints(steps), length = curve.getLength(), run = curve.getLengths(steps), all = run[steps];
  // paced: quanta strada è fatta quando si passa per il punto k (0..1) dell'elenco. Punti fitti = volo lento.
  const paced = (k) => { const x = clamp(k, 0, 1) * steps, i = Math.min(steps - 1, Math.floor(x)); return (run[i] + (run[i + 1] - run[i]) * (x - i)) / all; };
  return { length, paced, at(k, out) { const x = clamp(k, 0, 1) * steps, i = Math.min(steps - 1, Math.floor(x)); return out.lerpVectors(list[i], list[i + 1], x - i); } };
}

// Lo stesso percorso, che dopo la fine (k = 1) continua lungo altri punti fino a k = end. Fino a 1 non cambia nulla.
export function extendRoute(route, points) {
  const more = createRoute(points, 400), end = 1 + more.length / route.length;
  return { ...route, end, on: (k) => 1 + (end - 1) * more.paced(k), at: (k, out) => (k <= 1 ? route.at(k, out) : more.at((k - 1) / (end - 1), out)) };
}

// Punto del filo con il suo respiro: più ampio vicino all'aereo, fermo con "riduci movimento" e quando l'aereo si posa (rest = 1).
export function floatAt(route, k, { head, time, reduced, rest = 0 }, out) {
  route.at(k, out);
  if (reduced) return out;
  const near = THREE.MathUtils.smoothstep(k, head - 0.06, head), air = 1 - rest;
  out.y += (Math.sin(time * 1.1) * 0.022 * near + Math.sin(time * 0.7 + k * 50) * 0.006) * air + Math.sin(time * 1.3) * 0.003 * rest;
  out.x += Math.sin(time * 0.5 + k * 30) * 0.008 * air;
  return out;
}
