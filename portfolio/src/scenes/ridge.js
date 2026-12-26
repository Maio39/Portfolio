import * as THREE from 'three';
import { cairns } from '../engine/cairns';
import { trail } from '../engine/trail';
import { createLight, setLight } from '../look/day';
import { createRoute } from '../look/flight';
import { createPlane } from '../look/plane';
import { createRidges } from '../look/ridges';
import { SKY_GLSL, createSky } from '../look/sky';
import { bakeStone, createStones, stoneUniforms } from '../look/stone';
import { createThread } from '../look/thread';
import { noiseTexture } from './forest/kit';
import { dice } from './forest/place';
import { airUniforms, setAir } from './ridge/air';
import { createGrass } from './ridge/grass';
import { createMarkers } from './ridge/markers';
import { createSea } from './ridge/mist';
import { createPebbles } from './ridge/pebbles';
import { BAND, CAIRNS, GEAR, ROUTE, SUN, bandOf, cairnProgress, crest, eye, ground, look, pace, walk } from './ridge/place';
import { boulder, cliffMaterial, createSunMap, packStone, terrain } from './ridge/rock';

// La cresta: un crinale sopra le nuvole, percorso a piedi. 0-.55 sentiero (tre pile di pietre), .55-1 salita verso la cima.
const { lerp, smoothstep: ss, degToRad } = THREE.MathUtils;
const NEAR = 3.3;
// le pile sono fatte come quella della meditazione, con pietre più piccole; ognuna ha le sue
const TINTS = ['#8f887d', '#827a6e', '#a59a89', '#7d7469', '#b0a594', '#91806c'];
const pile = (i) => {
  const { rr } = dice(31 + i * 17), at = CAIRNS[i], y = ground(at.x, at.d), n = 5 + (i === 1 ? 1 : 0);
  return Array.from({ length: n }, (_, k) => {
    const s = [0.40, 0.29, 0.225, 0.17, 0.115, 0.075][k] * rr(0.93, 1.07), h = [0.36, 0.40, 0.46, 0.44, 0.62, 0.66][k] * rr(0.9, 1.1);
    return { x: at.x + (k ? rr(-0.028, 0.028) : 0), z: -at.d + (k ? rr(-0.02, 0.02) : 0), y: y + 0.07, size: [s, s * h, s * rr(0.78, 0.92)], turn: rr(0, 6.2), tilt: k ? rr(-0.06, 0.06) : 0.02, color: TINTS[(k * 2 + i) % 6], grain: [0.7, 0.5, 1, 1.6, 0.9, 0.7][(k + i) % 6], flat: rr(0.15, 0.32), on: k > 0, detail: 15 };
  });
};

const AIR = `${SKY_GLSL} uniform vec3 uEye; vec3 air(vec3 c,vec3 w,float z){ return mix(c,tone(haze(normalize(w-uEye))*uExposure),smoothstep(6.,60.,z)*.78); }`;

export function create({ renderer, small, reduced: still = false }) {
  const light = createLight(), uni = { ...light, ...stoneUniforms(), ...airUniforms(), ntex: { value: noiseTexture() }, piles: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 99, 0, 1)) }, flyer: { value: new THREE.Vector4(0, 99, 0, 0.2) }, thin: { value: 0.0006 } };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 260); camera.rotation.order = 'YXZ'; light.uSunDir.value.copy(SUN);
  const trash = [], keep = (x) => { trash.push(x); return x; }, add = (object, order) => { object.frustumCulled = false; object.renderOrder = order; scene.add(object); return object; };
  const route = createRoute(ROUTE, 1400), head = pace(route), gear = { route, near: NEAR, airGLSL: AIR, uniforms: uni }, thread = keep(createThread({ ...gear, segments: 760 })), plane = keep(createPlane(gear));
  const sky = keep(createSky({ uniforms: uni })), ridges = keep(createRidges({ uniforms: uni, distance: 78, tint: ['.74,.82,.90', '.16,.22,.25'] })), shadow = keep(createSunMap(uni, SUN, small ? 2048 : 4096));
  add(sky.object, 4); add(ridges.object, 5); add(thread.object, 6); add(plane.object, 7);
  const rough = { ...uni, stone: { value: null } };   // la roccia legge la trama con il rilievo già dentro
  keep(uni.ntex.value); const strips = [];   // pezzi del crinale, con il loro tratto
  let markers = null, off = () => {}, wide = 1, gone = false, built = false, height = 1, now = 0, where = 0, shaded = false, shot = 0, warmed = 0, breather = 0;
  const pause = async () => { if (performance.now() - breather > 8) { await new Promise((r) => { setTimeout(r); }); breather = performance.now(); } if (gone) throw new Error('cresta chiusa durante il caricamento'); };

  // massi: affioramenti ai lati del crinale, blocchi sui fianchi, pietrisco lungo il sentiero
  async function boulders() {
    const { rnd, rr } = dice(19), o = new THREE.Object3D(), material = keep(cliffMaterial(rough, { instanced: true, near: !small })), clear = (x, d, r) => CAIRNS.every((c) => Math.hypot(c.x - x, c.d - d) > 0.5 + r) && GEAR.every((c) => Math.hypot(c.x - x, c.d - d) > 0.35 + r * 1.5) && Math.abs(x - crest(d)) > 0.62 + r;
    const lists = [
      { n: small ? 60 : 130, detail: small ? 6 : 11, far: 3, size: () => rr(0.22, 0.62), from: 1.0, to: 3.8, sink: 0.35 }, { n: small ? 50 : 110, detail: small ? 5 : 9, far: 3, size: () => rr(0.5, 1.5), from: 3.6, to: 12, sink: 0.42 },
      { n: small ? 260 : 700, detail: small ? 2 : 3, far: 0, size: () => 0.05 + 0.1 * rnd() ** 2, from: 0.25, to: 3.8, sink: 0.25, loose: true }, { n: small ? 1300 : 3800, detail: 1, size: () => 0.010 + 0.035 * rnd() ** 2, from: 0.02, to: 2.8, sink: 0.25, loose: true, reach: 10 },
    ];
    for (const [q, l] of lists.entries()) {
      const make = async (detail) => { const all = []; for (let k = 0; k < (small ? 3 : 5); k++) { all.push(keep(boulder(q * 7 + k + 1, detail, { flat: q === 1 ? 1.25 : 0.95 }))); await pause(); } return all; }, kinds = await make(l.detail), plain = l.reach ? null : await make(l.far), groups = new Map();
      for (let i = 0, c = 0; i < l.n * 8 && c < l.n; i++) {
        if (i % 40 === 0) await pause();
        const d = -4 + (l.loose ? 66 * rnd() ** 1.6 : 72 * rnd()), s = l.size(), x = crest(d) + (rnd() < 0.5 ? -1 : 1) * lerp(l.from, l.to, rnd() ** 1.4); if (!(l.loose ? CAIRNS.every((p) => Math.hypot(p.x - x, p.d - d) > 0.42) && GEAR.every((p) => Math.hypot(p.x - x, p.d - d) > 0.4) : clear(x, d, s))) continue;
        const y = l.loose ? ground(x, d) : Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ground(x + a * s * 0.9, d + b * s * 0.7))) + s * 0.12; o.position.set(x, y + s * (0.5 - l.sink * 1.6) * (l.loose ? 0.5 : 1), -d);
        // gli affioramenti seguono l'inclinazione degli strati, il pietrisco è sparso a caso
        o.rotation.set(l.loose ? rr(-0.5, 0.5) : rr(-0.12, 0.16), l.loose ? rnd() * 6.3 : rr(-0.5, 0.5), l.loose ? rr(-0.5, 0.5) : -0.3 + rr(-0.12, 0.12)); o.scale.set(s * rr(0.95, 1.5), s * rr(0.6, 0.95), s * rr(0.8, 1.2)); o.updateMatrix();
        const band = bandOf(d), key = `${band} ${(band + (c++ % 2)) % kinds.length}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push({ m: o.matrix.clone(), ik: [rr(0.8, 1.18), 1, 0.1 + rnd() * 9, s], y });
      }
      for (const [key, list] of groups) {
        const [band, kind] = key.split(' ').map(Number), ik = new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((b) => b.ik)), 4), ig = new THREE.InstancedBufferAttribute(Float32Array.from(list, (b) => b.y), 1);
        [kinds, plain].forEach((set, far) => {
          if (!set) return;
          const shape = set[kind], g = keep(new THREE.BufferGeometry()), mesh = keep(new THREE.InstancedMesh(g, material, list.length)); g.setIndex(shape.index); ['position', 'normal'].forEach((k) => g.setAttribute(k, shape.attributes[k])); g.setAttribute('ik', ik); g.setAttribute('ig', ig); list.forEach((b, i) => mesh.setMatrixAt(i, b.m));
          add(mesh, 1); if (!far) shadow.add(mesh); strips.push({ object: mesh, band, reach: l.reach ?? 99, far: plain ? far === 1 : undefined });
        });
        await pause();
      }
    }
  }
  // si disegna solo ciò che sta davanti; il pietrisco minuto solo da vicino, l'erba lontana in versione leggera
  const cull = (d) => strips.forEach((s) => { const from = s.band * BAND - 5, ahead = from - d, close = ahead < 9; s.object.visible = from + BAND > d + 0.2 && ahead < (s.reach ?? 99) && (s.far === undefined || s.far !== close); });

  // ombra di contatto sotto le pile e i sassi: si calcola solo per i quattro più vicini davanti a chi guarda
  const feet = [...CAIRNS.map((c) => [c, 1]), ...GEAR.map((g) => [g, 1.55])].map(([c, w]) => new THREE.Vector4(c.x, ground(c.x, c.d) + 0.02, -c.d, w));
  const stand = (d) => { let i = feet.findIndex((f) => -f.z > d); if (i < 0) i = feet.length - 4; uni.piles.value.forEach((f, k) => f.copy(feet[Math.min(i + k, feet.length - 1)])); };

  // la pila sotto il dito: si prova con una capsula larga attorno alle pietre
  const heaps = [], v = new THREE.Vector3();
  const hit = (x, y) => heaps.findIndex((h, i) => {
    v.set(CAIRNS[i].x, feet[i].y, -CAIRNS[i].d); const far = v.distanceTo(camera.position); if (far > 7 || Math.abs(where - cairnProgress(i)) > 0.09) return false;
    v.project(camera); const low = v.y; v.set(CAIRNS[i].x, h.top() + 0.05, -CAIRNS[i].d).project(camera); const half = 0.5 / (far * Math.tan(degToRad(camera.fov / 2)) * camera.aspect); return Math.abs(x - v.x) < half && y > low - 0.06 && y < v.y + 0.08;
  });

  return {
    scene, camera, plane, thread, heaps, uniforms: uni, maxDpr: 1.5,
    async load() {
      if (built) return;
      const stone = keep(await bakeStone(renderer, small ? 1024 : 2048)); if (gone) { stone.dispose(); return; }
      uni.stone.value = stone.grain; uni.stoneN.value = stone.bump; const packed = keep(await packStone(renderer, stone, small ? 1024 : 2048)); rough.stone.value = packed.texture;
      const cliff = keep(cliffMaterial(rough, { near: !small })); for (const g of await terrain({ small, pause })) { const land = new THREE.Mesh(keep(g), cliff); add(land, 2); shadow.add(land); }
      await boulders();
      for (const i of [0, 1, 2]) {
        const own = { ...uni, ...stoneUniforms(), stone: uni.stone, stoneN: uni.stoneN, uEye: uni.uEye };
        const stack = []; for (const o of createStones({ defs: pile(i), uniforms: own })) { o.material.uniforms.k.value.w = 0; keep(o.geometry); keep(o.material); add(o, 0); stack.push(o); shadow.add(o); await pause(); }
        const heap = keep(createPebbles({ stones: stack, uniforms: own, seed: i + 3 })); heap.objects.forEach((o) => add(o, 0)); heaps.push(heap); stack.forEach((object) => strips.push({ object, band: bandOf(CAIRNS[i].d + 1) }));
      }
      const signs = keep(await createMarkers({ uniforms: uni, pause })); signs.objects.forEach((o, i) => { add(o, 0); shadow.add(o); strips.push({ object: o, band: bandOf(GEAR[i].d), reach: 26 }); }); await pause();
      const grass = keep(await createGrass({ uniforms: uni, small, pause })); grass.bands.forEach((b) => { add(b.object, 3); strips.push(b); }); await pause();
      const sea = keep(createSea({ uniforms: uni, small })); add(sea.object, 3);
      await pause(); await shadow.ready(renderer); await pause(); await renderer.compileAsync(scene, camera); markers = signs; off = trail.onPick((i) => signs.knock(i, now)); built = true;
    },
    resize(w, h) { height = h; wide = w; camera.aspect = w / h; this.maxDpr = small ? 1.75 : THREE.MathUtils.clamp(Math.sqrt(2.1e6 / (w * h)), 0.85, 1.5); },
    // il primo disegno di ogni materiale è lento: uno per fotogramma, in un angolo invisibile; per primo le ombre
    warm(r) {
      if (!shaded) { shaded = shadow.draw(r, shot++); return false; }
      const list = scene.children, from = warmed++ * 6; if (from >= list.length) return true;
      list.forEach((x, i) => { x.visible = i >= from && i < from + 6; }); r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.setRenderTarget(null); r.render(scene, camera); r.setScissorTest(false); list.forEach((x) => { x.visible = true; });
      return false;
    },
    tap(x, y) { const m = markers ? markers.hit(((x + 1) / 2) * wide, ((1 - y) / 2) * height) : -1; if (m >= 0) { trail.pick(m); return; } const i = hit(x, y); if (i >= 0 && !cairns.add(i)) heaps[i].shake(now); },
    update({ p, dt, time, pointer, reduced, day }) {
      now = time; where = p; heaps.forEach((h, i) => h.update(cairns.value[i], time, reduced || still));
      const life = reduced || still ? 0 : 1, port = 1 - ss(camera.aspect, 0.5, 1.3);
      setLight(light, day); setAir(uni); cull(walk(p)); stand(walk(p) + 0.3); light.t.value = time; camera.fov = lerp(38, 56, port); eye(p, camera.position);
      const turn = look(p, camera.position, { at: lerp(0.42, 0.04, port), half: Math.tan(degToRad(camera.fov / 2)) * camera.aspect, pitch: lerp(-0.125, -0.25, port) });
      camera.position.x += life * pointer.x * 0.1; camera.position.y += life * (pointer.y * 0.04 + Math.sin(time * 0.35) * 0.008); camera.rotation.set(turn.y, turn.x, 0);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(); uni.uEye.value.copy(camera.position); uni.thin.value = (1.1 * Math.tan(degToRad(camera.fov / 2))) / height; sky.update(camera);
      if (markers) { markers.update(time); if (!reduced && !still) trail.publish(markers.place(p, camera, wide, height)); }
      const f = { head: head(p), time, dt, reduced, camera, height }; thread.update(f); plane.update(f); uni.flyer.value.set(...plane.object.position, plane.object.scale.x);
    },
    render(r) { r.getDrawingBufferSize(light.res.value); r.setRenderTarget(null); r.render(scene, camera); },
    // le forme costano da rifare: uscendo si tengono
    sleep() { if (trail.placed && markers) trail.publish(markers.hide()); },
    dispose() { gone = true; off(); trail.publish(null); trash.splice(0).forEach((x) => x.dispose()); },
  };
}
