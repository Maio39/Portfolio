// Le tecnologie: sassi col segnavia bianco e rosso dei sentieri, uno dopo l'altro lungo la salita.
import * as THREE from 'three';
import { rock, stoneMaterial, stoneUniforms } from '../../look/stone';
import { RED } from '../../look/thread';
import { dice } from '../forest/place';
import { AHEAD, GEAR, WORK, ground, walk } from './place';

const { smoothstep: ss } = THREE.MathUtils, COLORS = ['#8f887d', '#7d7469', '#a59a89', '#86796b', '#988f82'];
const LABEL = { wide: 150, tall: 46, far: 13 };      // spazio di un nome sullo schermo, in pixel; distanza oltre cui sparisce
// un colpetto: il sasso si solleva appena, ricade due volte e si ferma
export const hop = (t) => { let v = 0.95, at = t; const g = 6.5; for (let i = 0; i < 3; i++) { const long = (2 * v) / g; if (at < 0) return 0; if (at < long) return v * at - (g * at * at) / 2; at -= long; v *= 0.38; } return 0; };

export async function createMarkers({ uniforms, pause }) {
  const own = { ...uniforms, ...stoneUniforms(), stone: uniforms.stone, stoneN: uniforms.stoneN, uEye: uniforms.uEye };
  const list = [];
  for (const [i, g] of GEAR.entries()) {
    const { rr } = dice(70 + i * 7), s = g.size, h = s * rr(0.74, 0.86);
    const o = new THREE.Mesh(rock(i * 1.9 + 4, rr(0.2, 0.5), 0.1, 16), stoneMaterial(own, { color: COLORS[(i * 3) % 5], look: [1.1, rr(0.5, 1.2), 20 + i, 0], paint: RED }));
    o.scale.set(s, h, s * 0.8); o.rotation.set(-0.1 + rr(-0.05, 0.05), rr(-0.35, 0.35), rr(-0.08, 0.08)); o.position.set(g.x, ground(g.x, g.d) + h * 0.62, -g.d); o.frustumCulled = false; o.updateMatrixWorld();
    list.push({ o, y: o.position.y, tilt: o.rotation.z, h, at: -9 }); await pause();
  }
  const marks = GEAR.map(() => ({ x: 0, y: 0, sx: 0, sy: 0, r: 0, alpha: 0 })), v = new THREE.Vector3();
  return {
    objects: list.map((q) => q.o), marks,
    knock(i, time) { if (list[i]) list[i].at = time; },
    update(time) { list.forEach((q) => { const y = hop(time - q.at); q.o.position.y = q.y + y; q.o.rotation.z = q.tilt + y * 1.3; }); },
    // dove stanno i nomi: sopra ogni sasso, dal più vicino; chi finirebbe addosso a un altro o ai testi svanisce
    place(p, camera, width, height) {
      const here = walk(p), scale = height / (2 * Math.tan((camera.fov * Math.PI) / 360)), beside = ss(camera.aspect, 0.9, 1.1), seen = [];
      GEAR.forEach((g, i) => {
        const m = marks[i], q = list[i], ahead = g.d - here; m.alpha = 0; if (p < WORK || ahead < 1.2 || ahead > LABEL.far) return;
        v.set(g.x, q.y, -g.d); const far = v.distanceTo(camera.position); v.project(camera); m.sx = ((v.x + 1) / 2) * width; m.sy = ((1 - v.y) / 2) * height; m.r = (g.size * scale) / far;
        m.x = m.sx; m.y = m.sy - ((q.h + 0.03) * scale) / far - 6;
        let a = ss(p, WORK, WORK + 0.012) * ss(ahead, 1.6, 2.4) * ss(LABEL.far - ahead, 0, 2.5) * (1 - beside * (1 - ss(m.x / width, 0.42, 0.47))) * ss(m.x, 40, 64) * ss(width - m.x, 40, 64) * ss(m.y, 90, 130);
        // sul telefono il titolo sta in alto: i nomi più lontani gli lasciano il posto
        if (ahead > AHEAD + 0.8) a *= beside + (1 - beside) * ss(m.y, 212, 236) * ss(p, WORK + 0.03, WORK + 0.04);
        for (const b of seen) a *= Math.max(ss(Math.abs(m.y - b.y), LABEL.tall, LABEL.tall + 12), ss(Math.abs(m.x - b.x), LABEL.wide, LABEL.wide + 30));
        m.alpha = a; if (a > 0.02) seen.push(m);
      });
      return marks;
    },
    hide() { marks.forEach((m) => { m.alpha = 0; }); return marks; },
    hit: (x, y) => marks.findIndex((m) => m.alpha > 0.5 && Math.hypot(x - m.sx, y - m.sy) < Math.max(m.r * 1.15, 24)),
    dispose() { list.forEach(({ o }) => { o.geometry.dispose(); o.material.dispose(); }); },
  };
}
