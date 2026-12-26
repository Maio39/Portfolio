// Ciò che si muove nel bosco: vento, foglie, uccelli. Misure in metri, d = avanti (z = -d).
import * as THREE from 'three';
import { base, dice, path } from './place';
const { clamp, smoothstep: ss } = THREE.MathUtils;

// ---- vento: una brezza che va e viene, la folata del clic (un'onda che si allarga) e la mano, cioè il cursore
export const WIND = { gust: { value: new THREE.Vector4(0, 99, 0, 0) }, hand: { value: new THREE.Vector4(0, -9, 0, 0) }, handv: { value: new THREE.Vector3() }, wt: { value: 0 }, breeze: { value: 0 } };
export const WIND_GLSL = `uniform vec4 gust,hand; uniform vec3 handv; uniform float wt,breeze; varying float vwind;
  vec3 wind(vec3 w,float flex){ vec2 d=w.xz-gust.xz; float r=length(d)+.01, x=(gust.y*6.5-r)/2.4, e=(x>0.?x*exp(1.-x):0.)*gust.w*exp(-r*.05), ph=w.x*1.7+w.z*1.3, b=breeze*(.55+.45*sin(w.x*.35-w.z*.5-wt*.8));
    vec2 k=d/r*e*(.75+.4*sin(wt*10.+ph*2.))+vec2(.8,.35)*b*(.30*sin(wt*1.6+ph)+.12*sin(wt*4.1+ph*2.3)); vec3 o=w-hand.xyz; k+=handv.xz*hand.w*exp(-dot(o,o)*4.5); float m=length(k); k*=1./(1.+m*.35); return vec3(k.x,-.30*m/(1.+m*.35),k.y)*flex; }`;
export const push = (x, z, out) => {
  const g = WIND.gust.value, dx = x - g.x, dz = z - g.z, r = Math.hypot(dx, dz) + 0.01, q = (g.y * 6.5 - r) / 2.4, e = q > 0 ? q * Math.exp(1 - q) * g.w * Math.exp(-r * 0.05) : 0;
  out.set(dx / r * e, 0, dz / r * e);
  return e;
};

const V = new THREE.Vector3(),
  W = new THREE.Vector3(),
  Z = new THREE.Vector3(),
  Y = new THREE.Vector3(),
  X = new THREE.Vector3(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  S = new THREE.Vector3(),
  C = new THREE.Color(),
  AX = new THREE.Vector3();

// ---- foglie: qualcuna cade sempre, le altre stanno a terra finché il vento o la mano le alza
const leafShape = () => {
  const P = [], U = [], I = [], n = 7;
  for (let j = 0; j <= n; j++) {
    const v = j / n, w = 0.36 * Math.sin(Math.PI * v ** 0.8) ** 0.85 * (1 + 0.06 * (j % 2));
    for (const s of [-1, -0.5, 0, 0.5, 1]) { P.push(s * w, 0.10 * Math.abs(s) ** 1.6 - 0.22 * (v - 0.45) ** 2 + 0.05 * s * v, v - 0.5); U.push(s, v); }
    if (j < n) for (let i = 0; i < 4; i++) { const a = j * 5 + i; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
const TINTS = [[0.42, 0.17, 0.035], [0.50, 0.26, 0.045], [0.30, 0.11, 0.03], [0.55, 0.36, 0.07], [0.24, 0.12, 0.045], [0.36, 0.33, 0.06]];
export function createLeaves({ mat, ground, count, calm }) {
  const { rnd, rr } = dice(77),
    m = mat({ side: THREE.DoubleSide, roughness: 0.7 }, { thin: 0.30, live: 0.55, map: `{ float s=abs(vUv.x), v=vUv.y, vein=smoothstep(.10,.02,s)+.55*smoothstep(.16,.03,abs(fract((v-s*.32)*7.)-.5))*(1.-s*.6); diffuseColor.rgb*=.72+.55*n(vUv*vec2(3.,9.)+gp.xz*.01)-.26*vein; diffuseColor.rgb*=mix(1.,.62,smoothstep(.7,1.,s)); }` });
  m.defines = { ...m.defines, USE_UV: '' };
  const mesh = new THREE.InstancedMesh(leafShape(), m, count); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 25; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const L = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, C.setRGB(...TINTS[Math.floor(rnd() * TINTS.length)]).multiplyScalar(rr(0.75, 1.3)));
    return { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: rr(0.045, 0.078), k: rnd() * 6.28, easy: rr(0.10, 0.5), air: false, sky: i % 6 === 0, x: 0, born: false };
  });
  const up = new THREE.Vector3(0, 1, 0),
    rest = (l) => {
      const e = 0.06, x = l.p.x, d = -l.p.z;
      V.set(ground(x - e, d) - ground(x + e, d), 2 * e, ground(x, d + e) - ground(x, d - e)).normalize();
      l.q.setFromUnitVectors(up, V).multiply(Q.setFromAxisAngle(up, l.k));
      l.p.y = ground(x, d) + 0.012;
      l.air = false;
    };
  const spawn = (l, cd, far) => {
    const d = cd + (far ? rr(9, 13.5) : rr(1.2, 13.5));
    l.p.set(path(d) + rr(-1, 1) * (l.sky ? 3 : 1.9), 0, -d);
    l.age = 0;
    if (l.sky && !calm) {
      l.p.y = base(l.p.x, d) + rr(2.2, 6);
      l.air = true;
      l.v.set(0, -0.6, 0);
      l.w.set(rr(-3, 3), rr(-2, 2), rr(-3, 3));
      l.q.setFromAxisAngle(V.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), rnd() * 6);
    } else rest(l);
  };
  return { object: mesh, update(dt, t, cam, hand, wing) {
    const cd = -cam.z, h = Math.min(dt, 0.04);
    L.forEach((l, i) => {
      const d = -l.p.z; if (!l.born) { spawn(l, cd); l.born = true; } else if (d < cd + 0.15 || d > cd + 15) spawn(l, cd, d < cd + 0.15 && d > cd - 3);
      const e = push(l.p.x, l.p.z, W),
        hx = hand ? Math.exp(-((l.p.x - hand.p.x) ** 2 + (l.p.z - hand.p.z) ** 2) * 7) * hand.k : 0,
        near = wing ? Math.exp(-l.p.distanceToSquared(wing.p) * 5) * wing.k : 0;
      if (!l.air && !calm && (e > l.easy + 0.12 || hx > l.easy || near > l.easy)) {
        l.air = true;
        l.age = 0;
        l.v.set(W.x * 1.6 + (hand ? hand.v.x * hx * 1.1 : 0) + rr(-0.3, 0.3), 0.8 + e * rr(1.4, 3.4) + hx * rr(0.5, 1.3), W.z * 1.6 + (hand ? hand.v.z * hx * 1.1 : 0) + rr(-0.3, 0.3));
        l.w.set(rr(-9, 9), rr(-6, 6), rr(-9, 9));
      }
      if (l.air) {
        l.age += h;
        const sway = t * 2.3 + l.k;
        V.set(W.x * 3.2 + Math.sin(sway) * 0.55 + 0.12, -0.75 + 0.35 * Math.sin(sway * 2) + e * 1.5, W.z * 3.2 + Math.cos(sway * 0.8) * 0.4);
        l.v.lerp(V, 1 - Math.exp(-h * 2.4));
        l.p.addScaledVector(l.v, h);
        const a = l.w.length();
        l.w.multiplyScalar(Math.exp(-h * 0.5));
        AX.copy(l.w).multiplyScalar(1 / Math.max(a, 0.01));
        l.q.premultiply(Q.setFromAxisAngle(AX, (1.2 + a) * h));
        if (l.p.y < ground(l.p.x, -l.p.z) + 0.012 && l.v.y < 0) { if (l.sky && l.age > 1 && rnd() < 0.5) l.sky = true; rest(l); l.wait = rr(3, 9); }
      }
      else if (l.sky && !calm) { l.wait = (l.wait ?? 4) - h; if (l.wait < 0) spawn(l, cd); }
      mesh.setMatrixAt(i, M.compose(l.p, l.q, S.setScalar(l.s * ss(l.p.distanceTo(cam), 0.8, 1.5)))); }); mesh.instanceMatrix.needsUpdate = true; } };
}

// ---- uccelli in stormo: volano a balzi, scartano i tronchi, scappano dalla folata
export function createBirds({ geometry, material: m, trees, max = 16, calm }) {
  const { rnd, rr } = dice(5), g = geometry.clone(), beat = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); beat.setUsage(THREE.DynamicDrawUsage); g.setAttribute('beat', beat);
  const mesh = new THREE.InstancedMesh(g, m, max); mesh.frustumCulled = false; mesh.renderOrder = 24; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  let B = [], idle = 9; const lift = new THREE.Vector3(0, 1, 0);
  const one = (p, v, o = {}) => {
    if (B.length < max) B.push({ p, v, goal: v.clone(), ph: rnd() * 6, f: rr(9, 12), s: rr(0.92, 1.15), age: 0, cyc: rnd() * 3, wait: 0, climb: 0, bank: 0, fold: 0, amp: 1, ...o });
  };
  const cross = (cam, side = rnd() < 0.5 ? -1 : 1) => {
    const cd = -cam.z, d = cd + rr(5.2, 7.2), n = Math.round(rr(7, 11)), v0 = rr(5.2, 6.4), away = rr(0.25, 0.7);
    for (let i = 0; i < n; i++) one(new THREE.Vector3(cam.x + side * (d - cd) * 0.95 + side * (0.5 + i * rr(0.3, 0.6)), base(path(d), d) + 1.75 + rr(-0.5, 0.9), -(d + rr(-0.9, 1.6))), new THREE.Vector3(-side * v0, rr(-0.1, 0.5), -away * v0 * rr(0.7, 1.2)).multiplyScalar(rr(0.92, 1.08)), { ph: rnd() * 6 });
  };
  // stormo che supera chi guarda e segue il sentiero verso la luce, sempre più piccolo
  const pass = (cam) => {
    const cd = -cam.z, n = Math.round(rr(6, 9));
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1, d = cd - 0.4 - i * rr(0.12, 0.32), x = cam.x + s * rr(0.75, 1.5);
      one(new THREE.Vector3(x, cam.y + rr(0.15, 0.95), -d), new THREE.Vector3(0, 0.1, -rr(4.6, 5.6)), { trail: s * rr(0.25, 1.1), high: rr(1.35, 2.3) });
    }
  };
  const startle = (cam, at) => {
    const n = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const d = -cam.z + rr(5, 8.5), s = i % 2 ? 1 : -1, x = path(d) + s * rr(0.9, 2.3), away = Math.sign(x - at.x) || s;
      one(new THREE.Vector3(x, base(x, d) + 0.3, -d), new THREE.Vector3(away * rr(0.4, 1.4), rr(2.6, 3.8), -rr(2.6, 4.6)), { wait: Math.hypot(x - at.x, d + at.z) / 6.5 + rr(0, 0.35), climb: rr(0.7, 1.1), f: rr(12, 15) });
    }
  };
  return { object: mesh, cross, pass, startle, get alive() { return B.length; }, get list() { return B; }, update(dt, t, cam) {
    const h = Math.min(dt, 0.04); if (!calm) { idle -= h; if (idle < 0 && !B.length) { if (rnd() < 0.5) pass(cam); else cross(cam); idle = rr(14, 24); } }
    B = B.filter((b) => { b.wait -= h; if (b.wait > 0) return true; b.age += h;
      // davanti a un tronco si scarta di lato
      V.copy(b.goal);
      if (b.trail !== undefined) { const f = -b.p.z + 2.4; V.x = (path(f) + b.trail - b.p.x) * 1.6; V.y = (base(path(f), f) + b.high - b.p.y) * 1.1; }
      V.y += Math.sin(b.age * 2.1 + b.s * 20) * 0.5 + (b.climb ? -1.7 * (1 - Math.exp(-b.age)) : 0);
      const sp = Math.hypot(b.v.x, b.v.z) || 1;
      for (const q of trees) {
        const dx = q.x - b.p.x, dz = -q.d - b.p.z, ah = (dx * b.v.x + dz * b.v.z) / sp;
        if (ah < -0.2 || ah > 3.2) continue;
        const la = (dx * b.v.z - dz * b.v.x) / sp, w = q.r + 0.42;
        if (Math.abs(la) < w) { const k = (1 - Math.max(ah, 0) / 3.2) * (w - Math.abs(la)) / w * 15, s = la > 0 ? -1 : 1; V.x += (b.v.z / sp) * s * k; V.z -= (b.v.x / sp) * s * k; }
      }
      W.copy(b.v);
      b.v.lerp(V, 1 - Math.exp(-h * 2.6));
      b.p.addScaledVector(b.v, h);
      const turn = (W.x * b.v.z - W.z * b.v.x) / (sp * sp * h + 1e-6);
      b.bank += (clamp(turn * 0.22, -0.9, 0.9) - b.bank) * (1 - Math.exp(-h * 6));
      // volo a balzi: qualche battito, poi un attimo ad ali chiuse
      b.cyc = (b.cyc + h) % 1.15;
      const glide = b.climb && b.age < 1.6 ? 0 : ss(b.cyc, 0.78, 0.86) * (1 - ss(b.cyc, 1.04, 1.15));
      b.fold += (glide * 0.85 - b.fold) * (1 - Math.exp(-h * 22));
      b.ph += h * b.f * 6.283 * (1 - glide * 0.9);
      b.amp = 1 - 0.75 * b.fold;
      b.p.y += (glide ? -0.35 : 0.12) * h;
      const cd = -cam.z; return b.age < 9 && Math.abs(b.p.x - cam.x) < 26 && -b.p.z > cd - (b.age < 1.5 ? 5 : 1) && -b.p.z < cd + 45;
    });
    let n = 0;
    for (const b of B) {
      if (b.wait > 0) continue;
      Z.copy(b.v).normalize();
      Z.y *= 0.55;
      Z.normalize();
      X.crossVectors(lift, Z).normalize();
      Y.crossVectors(Z, X);
      M.makeBasis(X, Y, Z);
      Q.setFromAxisAngle(AX.set(0, 0, 1), b.bank);
      M.multiply(new THREE.Matrix4().makeRotationFromQuaternion(Q)).scale(S.setScalar(b.s * Math.min(1, b.age * 6 + 0.2))).setPosition(b.p);
      mesh.setMatrixAt(n, M);
      beat.setXYZ(n, b.ph, b.amp, b.fold);
      n++;
    }
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; beat.needsUpdate = true;
  } };
}

// ---- mano, folata, brezza: tutto ciò che fa chi guarda
export function createTouch({ camera, calm, birds }) {
  const ndc = new THREE.Vector2(), O = new THREE.Vector3(), R = new THREE.Vector3(), H = { p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), k: 0 }, old = new THREE.Vector3();
  let fresh = true, moved = false, power = 0;
  WIND.gust.value.set(0, 99, 0, 0); WIND.hand.value.set(0, -9, 0, 0);
  const hit = (out) => {
    O.copy(camera.position);
    R.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(O).normalize();
    for (let t = 0.7; t < 8; t += 0.12) { out.copy(O).addScaledVector(R, t); if (out.y < base(out.x, -out.z) + 0.22) return out; }
    return out.copy(O).addScaledVector(R, 3.6);
  };
  return { hand: H, move(x, y) {
    ndc.set(x, y);
    moved = true;
  }, leave() { fresh = true; }, gust(x, y) { if (calm) return; ndc.set(x, y); hit(old); power = 1; WIND.gust.value.set(old.x, 0, old.z, 1); birds.startle(camera.position, old); fresh = true; },
  update(dt, t) {
    WIND.wt.value = t;
    const g = WIND.gust.value;
    g.y += dt;
    g.w = power * (1 - ss(g.y, 2.4, 4.2));
    WIND.breeze.value = calm ? 0 : 0.10 + 0.55 * ss(Math.sin(t * 0.33) + 0.45 * Math.sin(t * 0.81 + 1), 0.2, 1.3);
    if (moved && !calm) {
      hit(V);
      if (fresh) {
        fresh = false;
      } else {
        W.subVectors(V, H.p).divideScalar(Math.max(dt, 0.008));
        W.y = 0;
        const s = W.length();
        if (s > 2.4) W.multiplyScalar(2.4 / s);
        H.v.lerp(W, 1 - Math.exp(-dt * 14));
        H.k = Math.min(1, H.k + s * dt * 2.6);
      }
      H.p.copy(V);
      moved = false;
    } else H.v.multiplyScalar(Math.exp(-dt * 3));
    H.k *= Math.exp(-dt * 2.2); WIND.hand.value.set(H.p.x, H.p.y, H.p.z, H.k); WIND.handv.value.copy(H.v).multiplyScalar(0.8);
  } };
}
