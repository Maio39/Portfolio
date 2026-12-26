// Il bosco fermo: terreno, alberi, sottobosco e luce. Lontano dal punto di vista ogni cosa ha una versione più leggera.
import * as THREE from 'three';
import { SHADE_GLSL, perchOn } from './beasts';
import { NRM, SHARP, geo } from './kit';
import { PATHW, SUN, base, dice, hash, noise, path, plant } from './place';
import INFO from './twigs.json';

const { smoothstep: ss, lerp } = THREE.MathUtils;
const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

export function createSun(scene, small) {
  const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.66, 0.34), 15);
  sun.castShadow = true;
  { const n = small ? 2048 : 4096; sun.shadow.mapSize.set(n, n); }
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.014;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  { // l'ombra copre tutta la passeggiata: il sole è basso, quindi in lunghezza basta poco. Si disegna una volta sola
    const v = new THREE.Matrix4().lookAt(SUN, new THREE.Vector3(), UP).invert(), b = new THREE.Box3();
    for (let d = 0; d <= 48; d += 2) for (const e of [-8, 8]) for (const y of [-0.5, 6]) b.expandByPoint(P3.set(path(d) + e, y, -d).applyMatrix4(v));
    const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    c.applyMatrix4(new THREE.Matrix4().copy(v).invert());
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(SUN, 90);
    Object.assign(sun.shadow.camera, { left: -s.x / 2, right: s.x / 2, top: s.y / 2, bottom: -s.y / 2, near: 1, far: 150 });
    sun.userData.span = [(90 - s.z / 2 - 1) / 149, (90 + s.z / 2 - 1) / 149, s.x, s.y];
  }
  // luce diffusa: la stessa volta dorata dell'inquadratura, riassunta in nove numeri invece di una mappa (molto più leggera)
  {
    const sh = new THREE.SphericalHarmonics3(), q = new THREE.Vector3(), c = new THREE.Color(), B = new Array(9).fill(0), N = 4000;
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), f = i * 2.39996;
      q.set(Math.cos(f) * r, y, Math.sin(f) * r);
      const a = Math.max(q.dot(SUN), 0), m = ss(y, 0, 0.5), k = ss(-y, -0.02, 0.2);
      c.setRGB(lerp(0.5, 0.13, m) + 2.1 * a ** 2 + 0.1 * m, lerp(0.42, 0.17, m) + 1.26 * a ** 2 + 0.11 * m, lerp(0.30, 0.11, m) + 0.56 * a ** 2 + 0.11 * m).lerp(new THREE.Color(0.085, 0.06, 0.036), k);
      THREE.SphericalHarmonics3.getBasisAt(q, B);
      for (let j = 0; j < 9; j++) sh.coefficients[j].addScaledVector(P3.set(c.r, c.g, c.b), B[j] * 4 * Math.PI / N);
    }
    scene.add(new THREE.LightProbe(sh, 2.1));
  }
  return sun;
}

// ombre morbide di aereo e animali sul terreno: li seguono, senza ridisegnare le ombre del bosco
const FLY = (at) => `{ vec2 bt=shades(${at},sunward); reflectedLight.directDiffuse*=bt.x*bt.y; reflectedLight.indirectDiffuse*=bt.y; } { vec3 v=flyer.xyz-${at}; float k=dot(v,sunward); vec3 o=v-sunward*k; float r=length(o*vec3(1.,1.5,1.)); reflectedLight.directDiffuse*=1.-.75*smoothstep(flyer.w*(1.25+.10*k),flyer.w*.45,r)*step(0.,k)*smoothstep(7.,3.,k); }`;

// maps: immagini; heights: altezze di fango, foglie e cortecce; pause: lascia respirare la pagina tra un pezzo e l'altro
export async function growWoods({ scene, small, mat, maps: X, heights, models: { lods, needles }, beasts, pause, camera }) {
  const { rnd, rr } = dice(11), { mudH, litter, barkH, pineH } = heights;
  const ground = (x, d) => { const w = PATHW(x, d); return base(x, d) + w * (mudH(x / 2.35, d / 2.35) - 0.5) * 0.03 + (1 - w) * (litter(x / 1.7, d / 1.7) - 0.4) * 0.05; };
  const add = (mesh, cast = true) => { mesh.castShadow = cast; mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  // Un gregge: tante copie dello stesso oggetto, ognuna col dettaglio giusto per quanto è lontana
  const blobs = [], blob3 = (x, d, r, k) => blobs.push([x, d, r, k]), herds = [], fitting = [], frustum = new THREE.Frustum(), ball = new THREE.Sphere(), FM = new THREE.Matrix4();
  function herd(levels, list, { far = 99, behind = 1.2, shadow = 1, size = 1, up = 0.3 } = {}) { // levels: [{ parts: [[geometria, materiale]], to: metri }]
    list = list.map((m) => ({ m, x: m.elements[12], d: -m.elements[14], c: new THREE.Vector3(m.elements[12], m.elements[13] + up, m.elements[14]), r: size * Math.hypot(m.elements[0], m.elements[1], m.elements[2]) })).sort((a, b) => a.d - b.d);
    if (!list.length) return;
    const L = levels.map(({ parts, to = 999 }) => ({ to, set: parts.map(([g, m]) => {
    const o = new THREE.InstancedMesh(g, m, list.length);
    o.count = 0;
    o.renderOrder = order(m, to);
    return add(o, shadow >= 0);
  }) }));
    herds.push({ list, L, far, behind, shadow, was: '' });
  }
  const order = (m, to) => (to > 900 ? 40 : to > 9 ? 20 : 0) + (m.alphaTest ? 8 : 0) + (to > 6 && to < 9 && !m.alphaTest ? -2 : 0);
  function sort(h, cx, cd, all) {
    const n = h.L.map(() => 0); let key = '';
    if (!all) {
      for (const q of h.list) {
        const e = q.d - cd, D = e < -h.behind ? 1e9 : Math.hypot(q.x - cx, e);
        q.l = D > h.far || !frustum.intersectsSphere(ball.set(q.c, q.r + 0.15)) ? 9 : h.L.findIndex((l) => D < l.to);
        key += q.l;
      }
      if (key === h.was) return 0;
      h.was = key;
    } else { h.was = 'all'; for (const q of h.list) q.l = Math.min(h.shadow, h.L.length - 1); }
    for (const q of h.list) if (q.l >= 0 && q.l < 9) { h.L[q.l].set.forEach((o) => o.setMatrixAt(n[q.l], q.m)); n[q.l]++; }
    h.L.forEach((l, i) => l.set.forEach((o) => {
      o.count = n[i];
      o.visible = n[i] > 0;
      if (n[i]) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n[i] * 16); o.instanceMatrix.needsUpdate = true; }
    }));
    return 1;
  }
  const place = (x, y, d, rx, ry, rz, s, sy) => M4.compose(P3.set(x, y, -d), QT.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S3.set(s, sy ?? s, s)).clone();
  const flat = (x, d, ry, s, y = -0.004) => {
  const e = 0.25, a = (base(x + e, d) - base(x - e, d)) / (2 * e), b = (base(x, d + e) - base(x, d - e)) / (2 * e);
  return M4.compose(P3.set(x, base(x, d) + y, -d), QT.setFromUnitVectors(UP, new THREE.Vector3(-a, 1, b).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry)), S3.setScalar(s)).clone();
};

  // ---- terreno: strisce lungo il sentiero, fitte al centro. Dietro chi guarda spariscono, lontano si diradano
  const strips = [];
  const MUD = 'vec3(1.15,1.05,.95)', GMOSS = 'smoothstep(.50,.70,fbm(gp.xz*.85+4.)+.16*(n(gp.xz*13.)-.5)+.10*(n(gp.xz*60.)-.5))';
  {
    const m = mat({}, { uni: { beasts, md: { value: X.mud_d }, mn: { value: X.mud_n }, ld: { value: X.leaves_d }, ln: { value: X.leaves_n } }, head: SHADE_GLSL + 'uniform sampler2D md,mn,ld,ln; float W0,MO,near0; vec2 ua,ub,dux,duy,dvx,dvy;',
    map: `ua=vec2(gp.x,-gp.z)/2.35; ub=vec2(gp.x,-gp.z)/1.7; near0=smoothstep(16.,9.,length(vViewPosition)); dux=dFdx(ub); duy=dFdy(ub); dvx=dFdx(ua); dvy=dFdy(ua); vec3 a=texture2D(md,ua,${SHARP}).rgb, b=texture2D(ld,ub,${SHARP}).rgb; float hb=dot(b,vec3(.33));
      W0=smoothstep(.35,.65,vColor.r+(hb<.1?.12:-.08)+(n(gp.xz*9.)-.5)*.5); MO=${GMOSS}*(1.-smoothstep(.25,.8,vColor.r));
      float g=.5; if(near0>0.) g=mix(.5,fbm(gp.xz*38.)*.7+n(gp.xz*190.)*.5,near0); vec3 moss=mix(vec3(.022,.034,.006),vec3(.115,.150,.022),g*g*1.15); vec3 c=mix(b*vec3(.95,.72,.50),a*${MUD},W0); c=mix(c,moss,MO*.92); c*=.72+.5*fbm(gp.xz*.45); diffuseColor.rgb=c;`,
    rough: 'float roughnessFactor=mix(mix(.92,.70,W0),1.,MO*.8);',
    normal: `{ vec3 q=vec3(.5,.5,.9); if(near0>0.) q=mix(q,mix(textureGrad(ln,ub,dux,duy).xyz,textureGrad(mn,ua,dvx,dvy).xyz,W0),near0); occl=mix(q.z,1.,MO*.5)*.95*vColor.g; vec2 k=(q.xy*2.-1.)*.95; if(near0>0.&&MO>.02){ vec2 e=vec2(.004,0.); float g0=n(gp.xz*130.); k=mix(k,vec2(g0-n((gp.xz+e)*130.),g0-n((gp.xz+e.yx)*130.))*.4,MO*.85*near0); } normal=normalize(normal+(viewMatrix*vec4(k.x,0.,-k.y,0.)).xyz); }`, after: 'reflectedLight.directDiffuse*=vec3(2.5,2.3,2.);' + FLY('gp') });
    m.vertexColors = true;
    const NX = small ? 90 : 150,
    STEP = small ? 0.05 : 0.032,
    ROWS = 90,
    D0 = 0.3,
    count = Math.ceil(44 / (ROWS * STEP)),
    rows = count * ROWS + 1,
    A = new Float32Array((NX + 3) * (rows + 2) * 5),
    W = NX + 3,
    side = (i) => { const u = (i / NX) * 2 - 1; return Math.sign(u) * (1.6 * Math.abs(u) + 1.8 * Math.abs(u) ** 3); };
    for (let j = -1; j <= rows; j++) {
      if (j % 30 === 0) await pause();
      const d = D0 + j * STEP, c = path(d);
      for (let i = -1; i <= NX + 1; i++) { const x = c + side(i), k = ((j + 1) * W + i + 1) * 5; A[k] = x; A[k + 1] = ground(x, d); A[k + 2] = -d; A[k + 3] = PATHW(x, d); }
    }
    const indexes = [1, 2, 5].map((s) => {
    const ix = [];
    for (let j = 0; j < ROWS; j += s) for (let i = 0; i < NX; i += s) { const a = j * (NX + 1) + i, b = a + s * (NX + 1); ix.push(a, a + s, b, a + s, b + s, b); }
    return new THREE.BufferAttribute(new Uint16Array(ix), 1);
  });
    for (let c = 0; c < count; c++) {
      await pause();
      const P = [], N = [], K = [];
      for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= NX; i++) {
        const k = ((c * ROWS + j + 1) * W + i + 1) * 5, l = k - 5, r = k + 5, u = k - W * 5, v = k + W * 5;
        P.push(A[k], A[k + 1], A[k + 2]);
        const ax = A[r] - A[l], ay = A[r + 1] - A[l + 1], bx = A[v] - A[u], by = A[v + 1] - A[u + 1], bz = A[v + 2] - A[u + 2];
        P3.set(ax, ay, 0).cross(S3.set(bx, by, bz)).normalize();
        N.push(P3.x, P3.y, P3.z);
        K.push(A[k + 3], 1, 0);
      }
      const o = add(new THREE.Mesh(geo(P, N, null, null, K), m)); o.renderOrder = 2; o.geometry.setIndex(indexes[0]); strips.push({ o, a: D0 + c * ROWS * STEP, b: D0 + (c + 1) * ROWS * STEP, indexes });
    }
    await pause(); // ai lati e in fondo
    const P = [], K = [], ix = [], nx = 150, nd = 170;
    for (let j = 0; j <= nd; j++) {
      if (j % 20 === 0) await pause();
      const d = 0.3 + 95 * (j / nd) ** 1.35;
      for (let i = 0; i <= nx; i++) {
        const u = (i / nx) * 2 - 1, x = path(Math.min(d, 60)) + Math.sign(u) * (2.2 * Math.abs(u) + 46 * Math.abs(u) ** 2.6), e = Math.abs(x - path(d)), hid = d < 43 && e < 3.0;
        P.push(x, base(x, d) - (hid ? 0.12 : 0.004), -d);
        K.push(PATHW(x, d), 1, 0);
        if (i < nx && j < nd) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
      }
    }
    await pause();
    const g = geo(P, null, null, ix, K);
    g.computeVertexNormals();
    add(new THREE.Mesh(g, m)).renderOrder = 30;
  }

  // ---- tronchi e chiome: poche forme, girate e scalate a caso
  const T = plant(); await pause();
  {
    const MOSSY = (tone) => ({ head: 'varying float hy;', normal: NRM(1.3), map: `#include <map_fragment>
      { vec3 c=diffuseColor.rgb; float L=dot(c,vec3(.3,.6,.1)), hy=gp.y; c=mix(vec3(L),c,.62)*${tone}; vec2 q=vec2(gp.x*3.+gp.z*3.,gp.y*2.2); float m=smoothstep(.40,.72,fbm(q)+.30*smoothstep(1.3,.2,hy)-.12*smoothstep(1.2,3.7,hy)+.12*(n(q*22.)-.5)); vec3 moss=mix(vec3(.020,.030,.006),vec3(.105,.135,.022),n(q*40.)*.6+n(q*95.)*.4); diffuseColor.rgb=mix(c,moss*(.5+L*2.6),m*.85); }` });
    const fix = (o) => ({ ...o, head: '' }),
    mA = mat({ map: X.bark_d, normalMap: X.bark_n }, fix(MOSSY('vec3(.62,.52,.42)'))),
    mB = mat({ map: X.pine_d, normalMap: X.pine_n }, fix(MOSSY('vec3(.60,.52,.46)')));
    const far = mat({ map: X.pine_d, color: new THREE.Color(0.5, 0.46, 0.38) });
    const R0 = 0.17,
    H = 22,
    trunk = (first, ph, lobes, na, ny) => {
      const P = [], U = [], ix = [], hm = first ? barkH : pineH, size = first ? 1 : 1.5, rep = first ? 1 : 1;
      for (let j = 0; j <= ny; j++) {
        const y = H * (j / ny) ** 2.2 - 0.15;
        for (let i = 0; i <= na; i++) {
          const a = (i / na) * 6.28319, u = (i / na) * rep, v = y / size, fl = Math.exp(-Math.max(y, 0) / 0.2), root = Math.max(0, Math.sin(a * lobes + ph)) ** 1.5;
          let r = R0 * (1 - 0.018 * y) * (1 + 0.05 * Math.sin(a * 2 + ph + y * 0.5) + fl * (0.28 + 0.95 * root) + 0.1 * Math.exp(-y / 0.9));
          r += (hm(u, -v) - 0.5) * 0.022;
          P.push(Math.cos(a) * r + Math.sin(y * 0.4 + ph) * 0.03, y, Math.sin(a) * r);
          U.push(u, -v);
          if (i < na && j < ny) { const k = j * (na + 1) + i; ix.push(k, k + na + 1, k + 1, k + 1, k + na + 1, k + na + 2); }
        }
      }
      const g = geo(P, null, U, ix);
      g.computeVertexNormals();
      const N = g.attributes.normal;
      for (let j = 0; j <= ny; j++) {
        const a = j * (na + 1), b = a + na;
        P3.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
        N.setXYZ(a, P3.x, P3.y, P3.z);
        N.setXYZ(b, P3.x, P3.y, P3.z);
      }
      return g;
    };
    const at = (t) => M4.compose(P3.set(t.x, t.y, -t.d), QT.setFromEuler(E.set(t.lean[1], t.a, t.lean[0], 'YXZ')), S3.set(t.r / R0, 1, t.r / R0)).clone();
    for (let k = 0; k < 5; k++) {
      await pause();
      const first = k < 3, ph = rnd() * 6, lobes = 4 + (k % 3), m = first ? mA : mB;
      herd([{ parts: [[trunk(first, ph, lobes, small ? 64 : 112, small ? 110 : 170), m]], to: 5.5 }, { parts: [[trunk(first, ph, lobes, 40, 70), m]], to: 17 }, { parts: [[trunk(first, ph, lobes, 12, 12), far]] }], T.filter((t) => Math.floor(t.k * 5) === k).map(at), { size: 12, up: 10 });
    }

    // rami: rametti fotografati lungo rami che scendono
    const green = mat({ map: X.twig, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75, color: new THREE.Color(0.78, 0.76, 0.6) }, { thin: 1.05, flex: 'min(length(position.xz)*.075,.17)' }),
    wood = mat({ color: new THREE.Color(0.045, 0.034, 0.025) }, { flex: 'min(length(position.xz)*.075,.17)' });
    const crown = (low, far, seed) => {
    const { rnd, rr } = dice(seed),
      P = [],
      N = [],
      U = [],
      I = [],
      WP = [],
      WI = [],
      WN = [],
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      dir = new THREE.Vector3(),
      side = new THREE.Vector3(),
      up = new THREE.Vector3(),
      nn = new THREE.Vector3(),
      n = 46;
    const leaf = (o, dr, s, sz, k) => {
      const c = INFO[k], cx = (k % 4) / 4, cy = Math.floor(k / 4) / 2, bx = c[0] / 512, i0 = P.length / 3;
      nn.crossVectors(s, dr).normalize();
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const f = (x - bx) * sz, h = y * sz;
        P.push(o.x + s.x * f + dr.x * h, o.y + s.y * f + dr.y * h - 0.1 * y * y * sz, o.z + s.z * f + dr.z * h);
        N.push(nn.x, nn.y, nn.z);
        U.push(cx + (0.004 + x * 0.992) / 4, cy + (0.996 - y * 0.992) / 2);
      }
      I.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
    };
    const stick = (p, q, r0, r1) => {
      dir.subVectors(q, p).normalize();
      side.set(dir.z, 0, -dir.x).normalize();
      up.crossVectors(side, dir);
      const k = WP.length / 3;
      for (const [o, r] of [[p, r0], [q, r1]]) for (let i = 0; i < 4; i++) {
        const t = i * 1.5708;
        nn.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t));
        WP.push(o.x + nn.x * r, o.y + nn.y * r, o.z + nn.z * r);
        WN.push(nn.x, nn.y, nn.z);
      }
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; WI.push(k + i, k + j, k + 4 + i, k + j, k + 4 + j, k + 4 + i); }
    };
    for (let i = 0; i < n; i++) {
      const y = lerp(low ? 1.9 : 2.3, 16, ((i + rnd()) / n) ** 1.25),
        an = rnd() * 6.283,
        grown = y > (low ? 2.7 : 3.7) + rr(-0.5, 0.7),
        Lm = grown ? rr(1.0, 2.2) * (1 - 0.35 * y / 22) : rr(0.25, 0.95),
        seg = grown ? 4 : 3;
      let el = grown ? rr(0.05, 0.25) : rr(-0.35, 0.15), h = an;
      a.set(Math.cos(an) * R0 * 0.8, y, Math.sin(an) * R0 * 0.8);
      for (let s = 0; s < seg; s++) {
        el -= grown ? 0.2 : rr(-0.15, 0.2);
        h += rr(-0.18, 0.18);
        b.set(a.x + Math.cos(h) * Math.cos(el) * Lm / seg, a.y + Math.sin(el) * Lm / seg, a.z + Math.sin(h) * Math.cos(el) * Lm / seg);
        const w = grown ? 0.013 : 0.010;
        if (!far || !grown) stick(a, b, w * (1 - s / seg) + 0.0025, w * (1 - (s + 1) / seg) + 0.002);
        if (grown && s > 0) for (let k = 0; k < 6; k++) {
          const f = rnd(),
            sg = k % 2 ? 1 : -1,
            hh = h + sg * rr(0.45, 1.05),
            dr = new THREE.Vector3(Math.cos(hh) * 0.9, -rr(0.12, 0.55), Math.sin(hh) * 0.9).normalize(),
            sd = new THREE.Vector3(-Math.sin(hh), rr(-0.35, 0.35), Math.cos(hh)).normalize(),
            sz = rr(0.26, 0.44),
            kk = Math.floor(rnd() * INFO.length);
          if (!far || k < 4) leaf(a.clone().lerp(b, f), dr, sd, far ? sz * 1.3 : sz, kk);
        }
        a.copy(b);
      }
    }
    return [[geo(P, N, U, I), green], [geo(WP, WN, null, WI), wood]];
  };
    for (let k = 0; k < 6; k++) {
      await pause();
      herd([{ parts: crown(k > 2, false, 40 + k), to: small ? 14 : 20 }, { parts: crown(k > 2, true, 40 + k) }], T.filter((t) => (t.near ? 0 : 3) + Math.floor((t.k * 7.3 % 1) * 3) === k).map((t) => M4.compose(P3.set(t.x, t.y, -t.d), QT.setFromEuler(E.set(t.lean[1], t.a * 1.7, t.lean[0], 'YXZ')), S3.setScalar(1)).clone()), { size: 9, up: 9 });
    }
  }

  // ---- sottobosco lungo tutto il cammino
  const spots = (n, d0, d1, near, far, ok = () => true) => {
  const L = [];
  for (let i = 0; i < n * 14 && L.length < n; i++) {
    const d = rr(d0, d1), e = lerp(near, far, rnd() ** 1.4) * (rnd() < 0.5 ? -1 : 1), x = path(d) + e;
    if (T.every((t) => Math.abs(t.d - d) > 1 || Math.hypot(t.x - x, t.d - d) > t.r + 0.16) && ok(x, d)) L.push([x, d]);
  }
  return L;
};
  await pause();
  { // felci
    const m = mat({ map: X.fern, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.62, color: new THREE.Color(0.88, 0.82, 0.6) }, { thin: 0.72, low: 0.30, flex: '.30*smoothstep(0.,.55,position.y)' }),
    list = [[], [], [], []],
    put = (x, d, k) => { blob3(x, d, 0.34, 0.45); list[k].push(place(x, base(x, d) + 0.02, d, rr(-0.12, 0.12), rnd() * 6.28, rr(-0.12, 0.12), rr(0.75, 1.25))); };
    [[-0.98, 2.35], [-1.35, 2.75], [1.25, 3.7], [-1.55, 3.7], [2.1, 4.2], [-1.4, 5.6]].forEach(([x, d], i) => put(x, d, 1 + (i % 2)));
    spots(small ? 380 : 560, 2, 58, 0.92, 7, (x, d) => noise(x * 0.55 + 7, d * 0.55) > 0.44).forEach(([x, d]) => put(x, d, Math.floor(rnd() * 4)));
    ['a', 'b', 'c', 'd'].forEach((k, i) => { const [a, b] = lods(`fern_${k}`); herd([{ parts: [[a, m]], to: small ? 5 : 7.5 }, { parts: [[b, m]] }], list[i], { far: 34, shadow: 0, size: 0.75 }); });
  }
  await pause();
  { // abeti giovani, sempre lontani dai piedi
    const m = mat({ side: THREE.DoubleSide, roughness: 0.6, color: new THREE.Color(1.0, 1.05, 0.88), vertexColors: true }, { thin: 0.8, low: 0.55, flex: 'min(.16*position.y*position.y,.30)' }),
    wood = mat({ color: new THREE.Color(0.05, 0.038, 0.026) }, { flex: 'min(.16*position.y*position.y,.30)' }),
    S = [[], []],
    G = [];
    [[-1.75, 5.7, 0, 1.0], [1.95, 5.4, 1, 0.95], [-2.9, 3.4, 0, 1.1]].forEach(([x, d, k, s]) => S[k].push(place(x, base(x, d), d, 0, rnd() * 6, 0, s)));
    spots(52, 7, 56, 1.35, 6).forEach(([x, d]) => S[Math.floor(rnd() * 2)].push(place(x, base(x, d), d, 0, rnd() * 6, 0, rr(0.6, 1.4))));
    ['a', 'b'].forEach((k, i) => {
      const w = lods(`fir_${k}_wood`)[0], n = `fir_${k}`;
      herd([{ parts: [[needles(n, small ? 0.5 : 1, small ? 1.7 : 1.3), m], [w, wood]], to: 5 }, { parts: [[needles(n, 0.3, 2.1), m], [w, wood]], to: 12 }, { parts: [[needles(n, 0.09, 3.6), m]] }], S[i], { far: 45, size: 0.9, up: 0.6 });
    });
    [[-3.4, 9.6, 0.36], [3.7, 8.7, 0.34]].forEach(([x, d, s]) => G.push(place(x, base(x, d), d, 0, rnd() * 6, 0, s)));
    spots(44, 11, 70, 2.7, 12).forEach(([x, d]) => G.push(place(x, base(x, d), d, 0, rnd() * 6, 0, rr(0.28, 0.6))));
    const w = lods('fir_m_wood')[0];
    herd([{ parts: [[needles('fir_m', small ? 0.4 : 0.8, 1.6), m], [w, wood]], to: 9 }, { parts: [[needles('fir_m', 0.25, 2.4), m], [w, wood]], to: 20 }, { parts: [[needles('fir_m', 0.08, 4.0), m]] }], G, { size: 5, up: 1.6 });
  }
  const perches = [];
  const pbr = (k, o = {}, x = {}) => mat({ map: X[`${k}_d`], normalMap: X[`${k}_n`], ...o }, { normal: NRM(1), ...x });
  await pause();
  { // sassi, radici, ceppi, tronchi caduti, rami secchi
    const rock = pbr('rock', { color: new THREE.Color(0.62, 0.68, 0.5) }),
    R = { '09': [[-1.28, 3.25, 0.42, -0.03], [1.6, 6.2, 0.5, -0.05]], 12: [[1.05, 4.6, 0.26, -0.02], [-2.3, 6.6, 0.7, -0.08]], '08': [[-1.0, 4.35, 0.3, 0]] };
    spots(34, 8, 50, 1.25, 6).forEach((q, i) => R[i % 2 ? '09' : 12].push([...q, rr(0.3, 0.8), -0.06])); spots(46, 2.5, 40, 0.78, 3).forEach((q) => R['08'].push([...q, rr(0.1, 0.28), -0.02]));
    for (const k in R) {
      const [a, b] = lods(`rock_${k}`);
      herd([{ parts: [[a, rock]], to: 8 }, { parts: [[b, rock]] }], R[k].map(([x, d, s, y]) => blob3(x, d, s * 0.85, 0.6) && place(x, base(x, d) + y, d, rr(-0.1, 0.1), rnd() * 6, rr(-0.1, 0.1), s)), { far: 45, size: 1.1, up: 0 });
    }
    {
      const [a, b] = lods('rock_12'),
      at = [[path(8.2) - 0.72, 8.2, 0.46, 0.6], [path(15.6) + 0.72, 15.6, 0.5, 2.1], [path(23.2) - 0.74, 23.2, 0.46, 4], [path(31.5) + 0.74, 31.5, 0.5, 1.2]].map(([x, d, s, r]) => blob3(x, d, s * 0.85, 0.6) && place(x, base(x, d) - 0.03, d, 0, r, 0, s));
      herd([{ parts: [[a, rock]], to: 8 }, { parts: [[b, rock]] }], at, { far: 45, size: 1.1, up: 0 });
      perches.push(...at.map((q) => perchOn(a, q)));
    } // posatoi del pettirosso
    const roots = pbr('root', {}, { uni: { beasts, gd: { value: X.mud_d } }, head: SHADE_GLSL + 'uniform sampler2D gd;', after: FLY('gp'), map: `#include <map_fragment>
    { vec3 c=diffuseColor.rgb; float L=dot(c,vec3(.33)), red=c.r/max(c.b,.004); vec3 m=texture2D(gd,vec2(gp.x,-gp.z)/2.35).rgb*${MUD}; vec3 wood=mix(vec3(L),c,.35)*vec3(.92,.82,.70); diffuseColor.rgb=mix(wood,m*(.45+L*5.),smoothstep(1.7,2.9,red)); }` });
    const A = [flat(0.55, 2.95, 1.35, 0.85, 0), flat(-0.6, 5.1, -1.2, 0.9, 0), flat(0.9, 7.6, 1.8, 0.9)],
    F = [flat(0.1, 3.7, 1.2, 1), flat(-0.05, 6.2, 1.7, 1.1), flat(0.35, 4.6, 1.9, 0.9), flat(0.5, 9.2, 1.5, 1.2)],
    D = [flat(0.7, 2.3, 1.75, 0.9), flat(0, 4.95, 1.3, 1), flat(-0.35, 2.75, 1, 0.8), flat(0.6, 8.2, 1.4, 1.2)];
    for (let d = 10; d < 40; d += rr(1.6, 2.9)) A.push(flat(path(d) + rr(-0.8, 0.8), d, 1.57 + rr(-0.6, 0.6) + (rnd() < 0.5 ? 3.14 : 0), rr(0.75, 1.0), 0));
    for (let d = 10; d < 40; d += rr(0.8, 1.8)) (rnd() < 0.5 ? F : D).push(flat(path(d) + rr(-0.45, 0.45), d, 1.5 + rr(-0.5, 0.5), rr(0.8, 1.2)));
    [['root_a', A], ['root_f', F], ['root_d', D]].forEach(([k, l]) => {
      const [a, b] = lods(k);
      herd([{ parts: [[a, roots]], to: 6 }, { parts: [[b, roots]] }], l, { far: 26, shadow: 0, size: 1.4, up: 0 });
    });
    {
      const [a, b] = lods('stump'),
      m = pbr('stump'),
      at = [[-1.95, 6.35, 1, 0.62], [path(15.2) + 1.7, 15.2, 2.2, 0.6], [path(24.5) - 1.75, 24.5, 4, 0.66], [path(33.5) + 1.8, 33.5, 0.4, 0.6]].map(([x, d, r, s]) => place(x, base(x, d) + 0.02, d, 0, r, 0, s));
      herd([{ parts: [[a, m]], to: 8 }, { parts: [[b, m]] }], at, { size: 1.2 });
    }
    {
      const [a, b] = lods('log'), m = pbr('log', { color: new THREE.Color(0.75, 0.7, 0.6) });
      herd([{ parts: [[a, m]], to: 9 }, { parts: [[b, m]] }], [[3.4, 5.6, 0.55, 0.75], [-5.2, 11, -0.4, 1], [path(17.5) - 3.1, 17.5, 0.9, 0.85], [path(27) + 3.2, 27, -0.7, 0.9], [path(38) - 3.4, 38, 0.3, 1]].map(([x, d, r, s]) => place(x, base(x, d) + 0.13, d, 0, r, 0.03, s)), { size: 2.6 });
    }
    {
      const m = pbr('dry', { color: new THREE.Color(0.7, 0.62, 0.52) });
      for (const k of 'ab') {
        const [a, b] = lods(`dry_${k}`);
        herd([{ parts: [[a, m]], to: 4.5 }, { parts: [[b, m]] }], spots(95, 1.8, 42, 0.5, 4).map(([x, d]) => flat(x, d, rnd() * 6, rr(0.35, 0.95), 0.012)), { far: 13, size: 0.8, up: 0 });
      }
    }
  }
  await pause();
  { // muschio vero vicino a chi guarda: cresce piano da terra mentre ci si avvicina, senza scatti
    const m = mat({ map: X.moss, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, color: new THREE.Color(1.2, 1.2, 0.62) }, { thin: 0.8, low: 0.02 }), old = m.onBeforeCompile;
    m.onBeforeCompile = (sh) => {
      old(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 o=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); transformed*=smoothstep(5.5,4.0,length(o.xyz)); }');
    };
    const wr = (i) => ((i + 128) & 255) - 128,
    wnoise = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y);
      let f = x - i, g = y - j;
      f = f * f * (3 - 2 * f);
      g = g * g * (3 - 2 * g);
      const h = (a, b) => hash(wr(a), wr(b));
      return lerp(lerp(h(i, j), h(i + 1, j), f), lerp(h(i, j + 1), h(i + 1, j + 1), f), g);
    },
    K = ['a', 'c', 'f', 'g', 'tall_a', 'tall_b'],
    g2 = (x, z) => { let a = 0.5, s = 0; for (let i = 0; i < 4; i++) { s += a * wnoise(x, z); [x, z] = [1.6 * x - 1.2 * z + 3.1, 1.2 * x + 1.6 * z + 3.1]; a *= 0.5; } return s; },
    G = K.map((k) => lods(`moss_${k}`)[0]),
    N = small ? 200 : 460,
    CH = 1;
    for (let c = 1; c < 36; c += CH) {
      await pause();
      for (const mid of [-2.1, -0.9, 0.9, 2.1]) {
        const L = K.map(() => []);
        let n = 0;
        for (let i = 0; i < 4000 && n < N; i++) {
          const d = c + rnd() * CH, x = path(d) + mid + rr(-0.6, 0.6);
          if (PATHW(x, d) > 0.35 || g2(x * 0.85 + 4, -d * 0.85 + 4) < 0.53) continue;
          n++;
          L[Math.floor(rnd() * 6)].push(place(x, ground(x, d) - 0.003, d, rr(-0.4, 0.4), rnd() * 6.28, rr(-0.4, 0.4), rr(1.0, 2.1)));
        }
        L.forEach((l, i) => {
          if (!l.length) return;
          const o = add(new THREE.InstancedMesh(G[i], m, l.length), false);
          l.forEach((q, j) => o.setMatrixAt(j, q));
          fitting.push({ o, a: c, b: c + CH, s: new THREE.Sphere(new THREE.Vector3(path(c + 0.5) + mid, 0.2, -(c + 0.5)), 0.95) });
        });
      }
    }
  }
  await pause();
  { // dove un tronco, un sasso o una felce tocca terra, la luce non entra
    T.forEach((t) => blob3(t.x, t.d, t.r * 1.5, 0.62)); const bin = {}; blobs.forEach((b) => { for (let i = Math.floor(b[1] - b[2] * 2.4); i <= b[1] + b[2] * 2.4; i++) (bin[i] ??= []).push(b); });
    for (const { o } of strips) {
      await pause();
      const q = o.geometry.attributes.position, c = o.geometry.attributes.color;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i), d = -q.getZ(i);
        let a = 1;
        for (const [bx, bd, r, k] of bin[Math.floor(d)] ?? []) { const e = (x - bx) ** 2 + (d - bd) ** 2; if (e < r * r * 5.7) a *= 1 - k * Math.exp(-e / (r * r) * 0.9); }
        c.setY(i, a);
      }
    } }
  function cull(cx, cd) {
    let k = 0;
    frustum.setFromProjectionMatrix(FM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const h of herds) k += sort(h, cx, cd);
    for (const s of strips) { const D = s.a - cd; s.o.visible = s.b > cd; const i = s.indexes[D < 4.5 ? 0 : D < 11 ? 1 : 2]; if (s.o.geometry.index !== i) s.o.geometry.setIndex(i); }
    for (const f of fitting) f.o.visible = f.b > cd + 0.8 && f.a < cd + 5.6 && frustum.intersectsSphere(f.s);
    return k;
  }
  // tutto in vista: serve una volta sola, per disegnare le ombre dell'intero bosco
  const showAll = () => { herds.forEach((h) => sort(h, 0, 0, true)); strips.forEach((s) => s.o.geometry.setIndex(s.indexes[1])); fitting.forEach((f) => { f.o.visible = false; }); };
  return { ground, trees: T, perches, cull, showAll };
}
