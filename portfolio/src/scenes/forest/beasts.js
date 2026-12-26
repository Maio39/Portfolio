// Animali di terra e pettirosso. Ogni corpo è una forma media più pochi modi di muoversi: lo shader li somma, così i movimenti sfumano l'uno nell'altro.
import * as THREE from 'three';
import { base, path } from './place';
const { clamp, lerp, smoothstep: ss } = THREE.MathUtils, W = 2048;

export async function createBodies(META, buffer, images, pause) {
  const out = {};
  for (const [name, m] of Object.entries(META)) {
    await pause();
    const { n, K, F, L } = m, g = new THREE.BufferGeometry(), at = (T, o, k) => new T(buffer, o, k), mean = at(Uint16Array, m.mean, n * 3), P = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) P[i] = (m.lo[i % 3] + (mean[i] / 65535) * m.r) * L;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(at(Int8Array, m.mnor, n * 3), 3, true));
    g.setAttribute('uv', new THREE.BufferAttribute(at(Uint16Array, m.uv, n * 2), 2, true));
    g.setIndex(new THREE.BufferAttribute(at(Uint16Array, m.ix, m.tri * 3), 1));
    const count = n * K * 2,
      D = new Uint16Array(W * Math.ceil(count / W) * 4),
      half = THREE.DataUtils.toHalfFloat,
      a = m.fine ? at(Int16Array, m.mode, n * K * 3) : at(Int8Array, m.mode, n * K * 3),
      b = m.nmode === null ? null : at(Int8Array, m.nmode, n * K * 3),
      u = L / (m.fine ? 32767 : 127),
      v = m.ns / 127;
    for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
      const s = (k * n + i) * 3, o = (k * n + i) * 8;
      for (let c = 0; c < 3; c++) { D[o + c] = half(a[s + c] * u); D[o + 4 + c] = b ? half(b[s + c] * v) : 0; }
    }
    const t = new THREE.DataTexture(D, W, D.length / W / 4, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true;
    const C = at(Float32Array, m.coef, F * K), clips = {}; let f0 = 0; for (const [nm, sec, k] of m.clips) { clips[nm.split('|').pop()] = { f0, k, sec }; f0 += k; }
    const sample = (clip, time, res, once) => {
      const c = clips[clip],
        x = once ? clamp(time / c.sec, 0, 1) * (c.k - 1) : (((time / c.sec) % 1) + 1) % 1 * c.k,
        i = Math.floor(x),
        f = x - i,
        p = (c.f0 + Math.min(i, c.k - 1)) * K,
        q = (c.f0 + (once ? Math.min(i + 1, c.k - 1) : (i + 1) % c.k)) * K;
      for (let k = 0; k < K; k++) res[k] = lerp(C[p + k], C[q + k], f);
      return res;
    };
    out[name] = { g, K, n, F, C, modes: t, clips, sample, map: images[name] };
  }
  return out;
}
const FETCH = (B, co) => `{ int id=gl_VertexID; vec3 dp=vec3(0.), dn=vec3(0.); for(int k=0;k<${B.K};k++){ int o=(k*${B.n}+id)*2; float c=${co}; dp+=texelFetch(modes,ivec2(o%${W},o/${W}),0).xyz*c; dn+=texelFetch(modes,ivec2((o+1)%${W},(o+1)/${W}),0).xyz*c; } transformed+=dp; objn=normalize(objn+dn); }`;
// pelo e penne in controluce: un filo d'oro sul contorno, dove il sole arriva davvero
const RIM = (k) => ({ rim: k });
export const bodyMat = (mat, B, uni, { feathers = false, rim = 0.5, warm = [1, 1, 1], sat = 1, live = 0.84, uni: more, fhead } = {}) => mat({ map: B.map, side: feathers ? THREE.DoubleSide : THREE.FrontSide, roughness: 0.9, color: new THREE.Color(...warm), ...(feathers ? { alphaTest: 0.4 } : {}) }, { live, ...(sat < 1 ? { map: `#include <map_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,${sat.toFixed(2)});` } : {}), vertex: FETCH(B, 'co[k]'), vhead: `uniform highp sampler2D modes; uniform float co[${B.K}];`, uni: { modes: { value: B.modes }, ...uni, ...more }, ...(fhead ? { head: fhead } : {}), ...RIM(rim) });
// passeri in stormo: la fase del battito è di ogni uccello
export const flockMat = (mat, B) => {
  const t = new THREE.DataTexture(new Uint16Array(Array.from({ length: B.F * B.K * 4 }, (_, i) => (i % 4 ? 0 : THREE.DataUtils.toHalfFloat(B.C[i / 4])))), B.K, B.F, THREE.RGBAFormat, THREE.HalfFloatType);
  t.needsUpdate = true;
  const m = mat({ map: B.map, side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.35 }, { live: 0.55, rim: 0.25, head: 'varying float vwing;', map: '#include <map_fragment>\ndiffuseColor.a*=mix(1.,smoothstep(.08,.26,abs(dot(normalize(vNormal),normalize(vViewPosition)))),vwing);', vhead: 'varying float vwing; attribute vec3 beat; uniform highp sampler2D modes,beats;', uni: { modes: { value: B.modes }, beats: { value: t } }, after: 'reflectedLight.indirectDiffuse*=.55;', vertex: `{ float fr=fract(beat.x/6.2832)*${B.F}.; int f0=int(fr)%${B.F}, f1=(f0+1)%${B.F}; ${FETCH(B, 'mix(texelFetch(beats,ivec2(k,f0),0).r,texelFetch(beats,ivec2(k,f1),0).r,fract(fr))')} vwing=smoothstep(.2,.35,abs(transformed.x)); transformed=(transformed-vec3(0.,.25,-.38))*.108; }` });
  m.userData.beats = t; return m;
};

const Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B3 = new THREE.Vector3(), M = new THREE.Matrix4(), X = new THREE.Vector3(), Z = new THREE.Vector3();
// che cosa sta facendo un corpo, e in quanto tempo passa ad altro
function actor(B, mesh, co, first) {
  const a = new Float32Array(B.K), b = new Float32Array(B.K), S = { clip: first, t: 0, from: first, ft: 0, w: 1, dur: 0.5, once: false, fonce: false };
  return { S, mesh, play(clip, dur = 0.6, once = false, t = 0) {
    if (S.clip === clip && S.once === once) return;
    S.from = S.clip;
    S.ft = S.t;
    S.fonce = S.once;
    S.clip = clip;
    S.t = t;
    S.once = once;
    S.w = dur ? 0 : 1;
    S.dur = dur || 1;
  }, tick(dt, speed = 1) {
    S.t += dt * speed;
    S.ft += dt;
    S.w = Math.min(1, S.w + dt / S.dur);
    B.sample(S.clip, S.t, a, S.once);
    if (S.w < 1) { B.sample(S.from, S.ft, b, S.fonce); const w = ss(S.w, 0, 1); for (let k = 0; k < B.K; k++) a[k] = lerp(b[k], a[k], w); }
    co.value.set(a);
  } };
}
const stand = (o, x, d, hx, hd, s, tilt = 1) => {
  const e = 0.7, y = (base(x + hx * e, d + hd * e) + base(x - hx * e, d - hd * e)) / 2, sl = (base(x + hx * e, d + hd * e) - base(x - hx * e, d - hd * e)) / (2 * e);
  Z.set(hx, sl * tilt, -hd).normalize();
  X.crossVectors(Y, Z).normalize();
  B3.crossVectors(Z, X);
  o.matrix.makeBasis(X, B3, Z).scale(A.setScalar(s)).setPosition(x, y, -d);
  o.matrixWorld.copy(o.matrix);
  return y;
};

export function createBeasts({ mat, bodies, scene, shade, perches, calm }) {
  const make = (name, first, o) => {
    const B = bodies[name], co = { value: new Float32Array(B.K) }, mesh = new THREE.Mesh(B.g, bodyMat(mat, B, { co }, o));
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.renderOrder = 22;
    scene.add(mesh);
    return actor(B, mesh, co, first);
  };
  // ---- cervi: brucano; quando ci si avvicina alzano la testa, guardano, e se ne vanno al passo. Gli zoccoli restano fermi a terra
  const STAGS = [{ d: 18.5, o: 3.1, h: -0.4, see: 9.2, wait: 1.5 }, { d: 37.8, o: -1.4, h: 0.65, see: 13.6, wait: 1.2 }].map((q, i) => {
    const s = -Math.sign(q.o);
    return { ...q, a: make('elk', 'Stand_Eating_01', { rim: 0.6, warm: [0.66, 0.58, 0.52], sat: 0.6, live: i ? 0.44 : 0.40 }), x: path(q.d) + q.o, hx: Math.cos(q.h) * s, hd: Math.sin(q.h), run: 0, state: 'bruca', t: 0, i, seed: i * 4.1 };
  });
  const stag = (q, dt, cd, cx, scare) => { const x = q.x + q.hx * q.run, d = q.d + q.hd * q.run, D = Math.hypot(x - cx, d - cd); q.t += dt;
    if (q.state === 'bruca' && (q.d - cd < q.see || (scare && D < 16))) { q.state = 'guarda'; q.t = 0; q.a.play('Stand_Breathing_01', 0.9); }
    else if (q.state === 'guarda' && !calm && (q.t > q.wait + 0.9 || D < 5)) { q.state = 'va'; q.t = 0; q.a.play('Walk', 0.7); }
    else if (q.state !== 'bruca' && q.d - cd > q.see + 5) { q.state = 'bruca'; q.run = 0; q.t = 0; q.a.play('Stand_Eating_01', 0); q.a.S.t = q.seed; }
    const v = q.state === 'va' ? ss(q.t, 0, 0.7) * (1 + 0.55 * ss(7.5, 7.5, D) + 0.6 * (1 - ss(D, 3.5, 7))) : 0;
    q.run = Math.min(q.run + v * 1.69 * dt, 26);
    q.a.tick(dt, q.state === 'va' ? Math.max(v, 0.15) : 1);
    const m = q.a.mesh; m.visible = d > cd - 1.5 && d - cd < 34 && q.run < 25.5 && D > 1.5; const y = stand(m, x, d, q.hx, q.hd, 0.92, 0.7); shade[q.i].set(x, m.visible ? y + 1.0 : -50, -d, 0.52);
  };
  // ---- volpe: seduta sul bordo, di tre quarti, guarda chi passa
  const fox = make('fox', 'GltfAnimation 0', { rim: 0.6 }), FD = 13.7, FX = path(FD) - 1.5, FS = 0.088, FO = { x: FX, y: base(FX, FD), r: 0 };
  {
    const a = 0.14, face = Math.PI - a, h = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    M.makeRotationY(face).scale(A.setScalar(FS)).setPosition(FX, FO.y + 2.70 * FS - 0.012, -FD);
    fox.mesh.matrix.copy(M);
    fox.mesh.matrixWorld.copy(M);
    FO.h = h;
  }
  // ---- pettirosso: aspetta sul prossimo ceppo e vola avanti quando ci si avvicina
  const fast = { value: 0.84 },
    rob = make('robin', 'land_idle_A1', { live: 'fast', uni: { fast }, fhead: 'uniform float fast;', feathers: true, rim: 0.35, warm: [0.9, 0.86, 0.8] }),
    RS = 0.098,
    R = { i: 0, state: 'posa', t: 0, yaw: 0, p: new THREE.Vector3().copy(perches[0]), from: new THREE.Vector3(), to: new THREE.Vector3(), mid: new THREE.Vector3(), v: new THREE.Vector3(), idle: 0 },
    FARP = new THREE.Vector3(path(47), base(path(47), 47) + 4.5, -47);
  const go = (i) => {
    R.i = i;
    R.state = 'vola';
    R.t = 0;
    R.from.copy(R.p);
    R.to.copy(i < perches.length ? perches[i] : FARP);
    const d = -(R.from.z + R.to.z) / 2;
    R.mid.set(path(d), base(path(d), d) + 1.5, -d);
    R.len = R.from.distanceTo(R.to);
    rob.play('land_fly_start_A', 0.18, true);
  };
  const curve = (k, o) => { const a = (1 - k) * (1 - k), b = 2 * k * (1 - k), c = k * k; return o.set(0, 0, 0).addScaledVector(R.from, a).addScaledVector(R.mid, b).addScaledVector(R.to, c); };
  const robin = (dt, cd, cx, scare, hand) => { R.t += dt; const near = perches[R.i];
    if (R.state === 'posa') {
      const D = Math.hypot(R.p.x - cx, -R.p.z - cd);
      if (!calm && (-R.p.z - cd < 2.6 || (scare && D < 7) || (hand && hand.k > 0.35 && hand.p.distanceTo(R.p) < 0.9))) go(R.i + 1); else {
        R.idle -= dt;
        if (R.idle < 0) { R.idle = 2.4 + (R.t * 7.3 % 1) * 3; rob.play(rob.S.clip === 'land_idle_A1' ? 'land_idle_A2' : 'land_idle_A1', 0.4); }
      }
    }
    // tornando indietro lo si ritrova sul ceppo precedente
    if (R.i > 0 && cd < -perches[R.i - 1].z - (R.state === 'vola' ? 4.2 : 3.4) && (R.state === 'vola' || R.i >= perches.length || -perches[R.i].z - cd > 11)) {
      let i = R.i - 1;
      while (i > 0 && cd < -perches[i - 1].z - 3.4) i--;
      R.i = i;
      R.p.copy(perches[i]);
      R.state = 'posa';
      R.yaw = 0;
      rob.play('land_idle_A1', 0);
    }
    if (R.state === 'vola') {
      const up = 0.42, T = R.len / 5.2, k = clamp((R.t - up) / T, 0, 1), e = ss(k, 0, 1) * 0.55 + k * 0.45;
      if (R.t > up + 0.25 && rob.S.clip === 'land_fly_start_A' && k < 0.8) rob.play('air_fly_A0', 0.2);
      if (k > 0) {
        curve(e, R.p);
        curve(Math.min(1, e + 0.02), R.v).sub(R.p);
        if (R.v.lengthSq() > 1e-8 && k < 0.97) R.yaw = Math.atan2(R.v.x, R.v.z);
        R.p.y += Math.sin(k * Math.PI) * 0.15;
      } else R.yaw = lerp(R.yaw, Math.atan2(R.mid.x - R.p.x, R.mid.z - R.p.z), 1 - Math.exp(-dt * 9));
      if (k >= 1) { if (R.i >= perches.length) R.state = 'via'; else { R.state = 'posa'; R.p.copy(near); R.idle = 1.5; rob.play('land_idle_A1', 0.28); } }
    }
    fast.value = R.state === 'vola' ? 0.55 : 0.84;
    if (R.state === 'posa' && !calm) {
      const w = Math.atan2(cx - R.p.x, -cd - R.p.z) + (R.i % 2 ? 0.55 : -0.55), e = Math.atan2(Math.sin(w - R.yaw), Math.cos(w - R.yaw));
      if (R.t > 0.5 && Math.abs(e) > 0.7) R.turn = true;
      if (Math.abs(e) < 0.03) R.turn = false;
      if (R.turn) R.yaw += e * (1 - Math.exp(-dt * 7));
    }
    rob.tick(dt);
    const m = rob.mesh;
    m.visible = R.state !== 'via' && -R.p.z > cd - 0.5 && -R.p.z - cd < 24;
    const pitch = R.state === 'vola' && R.t > 0.42 ? clamp(-R.v.y / (Math.hypot(R.v.x, R.v.z) + 1e-5), -0.4, 0.4) * 0.6 : 0;
    m.matrix.makeRotationY(R.yaw).multiply(M.makeRotationX(pitch)).scale(A.setScalar(RS)).setPosition(R.p);
    m.matrixWorld.copy(m.matrix);
    shade[3].set(R.p.x, m.visible ? R.p.y + 0.06 : -50, R.p.z, 0.05);
  };
  R.p.copy(perches[0]); R.yaw = 0.5; let first = true;
  const seen = [new THREE.Vector3(), new THREE.Vector3()], at = (q, o) => o.setFromMatrixPosition(q.a.mesh.matrix);
  return { hops(a, b) {
    STAGS.forEach((q, i) => { const o = i ? b : a; at(q, X); o.subVectors(seen[i], X); if (o.lengthSq() > 0.25) o.set(0, 0, 0); seen[i].copy(X); });
  }, info: () => ({ cervi: STAGS.map((q) => q.state + ' ' + q.run.toFixed(1)), pettirosso: R.state + ' ' + R.i }), shapes: [...STAGS.map((q) => q.a.mesh), fox.mesh, rob.mesh], update(dt, cam, scare, hand) {
    const h = calm ? 0 : Math.min(dt, 0.05), cd = -cam.z;
    if (first) { first = false; STAGS.forEach((q) => { q.a.S.t = q.seed; }); }
    STAGS.forEach((q) => stag(q, h, cd, cam.x, scare));
    fox.tick(calm ? 0 : h);
    fox.mesh.visible = FD > cd - 0.6 && FD - cd < 24;
    shade[2].set(FO.x, FO.y + 0.26, -FD, 0.17);
    robin(h, cd, cam.x, scare, hand);
  } };
}
// dove si posa: il punto più alto e ben appoggiato di un ceppo
export function perchOn(geometry, matrix) {
  const P = geometry.attributes.position, v = new THREE.Vector3(), top = [];
  for (let i = 0; i < P.count; i++) top.push(v.fromBufferAttribute(P, i).applyMatrix4(matrix).clone());
  top.sort((a, b) => b.y - a.y);
  const hi = top.slice(0, Math.ceil(top.length * 0.02)),
    c = hi.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(hi.length),
    q = hi.sort((a, b) => a.distanceToSquared(c) - b.distanceToSquared(c))[0];
  return new THREE.Vector3(q.x, q.y - 0.01, q.z);
}
export const SHADE_GLSL = `uniform vec4 beasts[4]; vec2 shades(vec3 w,vec3 sunward){ vec2 s=vec2(1.); for(int i=0;i<4;i++){ vec4 b=beasts[i]; vec3 v=b.xyz-w; if(dot(v,v)>(i<2?50.:i==2?9.:1.5)) continue; float k=dot(v,sunward); vec3 o=v-sunward*k; s.x*=1.-.78*smoothstep(b.w*(1.3+.10*k),b.w*.55,length(o*vec3(1.,1.15,1.)))*step(0.,k)*smoothstep(7.,3.5,k); float r=b.w*1.25; s.y*=1.-.42*exp(-dot(v.xz,v.xz)/(r*r))*smoothstep(3.2*b.w,1.2*b.w,v.y); } return s; }`;
