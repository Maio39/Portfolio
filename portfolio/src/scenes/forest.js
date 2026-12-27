import * as THREE from 'three';
import { createLight, dayAt, setLight } from '../look/day';
import { createRoute } from '../look/flight';
import { createPlane } from '../look/plane';
import { compileCalm, createPause, settle, slot } from '../look/pace';
import { send, upload } from '../look/pixels';
import { createThread } from '../look/thread';
import BEASTS_LARGE from './forest/beasts-large.json';
import BEASTS_SMALL from './forest/beasts-small.json';
import { createBeasts, createBodies, flockMat } from './forest/beasts';
import { createMat, createModels, noiseTexture, relief, texture, unzip } from './forest/kit';
import { WIND, createBirds, createLeaves, createTouch } from './forest/life';
import MODELS_LARGE from './forest/models-large.json';
import MODELS_SMALL from './forest/models-small.json';
import { createFog, createPicture } from './forest/picture';
import { ROUTE, SUN, aim, eye, pace } from './forest/place';
import { createSun, growWoods } from './forest/woods';

// Il bosco: un sentiero vero in tre dimensioni, percorso a piedi. Filo e aereo passano tra gli alberi, gli animali vivono lì.
const { clamp, lerp, smoothstep: ss } = THREE.MathUtils;
const IMAGES = ['mud', 'leaves', 'bark', 'pine', 'root', 'rock', 'stump', 'log', 'dry'].flatMap((k) => [`${k}_d`, `${k}_n`]).concat('fern', 'moss', 'twig');
const HEIGHTS = ['mud_h', 'leaves_h', 'bark_h', 'pine_h'], SKINS = ['elk', 'fox', 'robin', 'sparrow'], FLOCKS = [0.10, 0.36, 0.62, 0.86], AHEAD = [0.36, 0.86];
export const FILES = (small) => [...HEIGHTS.map((k) => `${k}.avif`), ...['models.bin', 'beasts.bin', ...[...IMAGES, ...SKINS].map((k) => `${k}.avif`)].map((f) => `${small ? 'small' : 'large'}/${f}`)];
// Pixel disegnati per fotogramma, e pixel dello schermo ricostruiti sommando i fotogrammi.
const DRAWN = (small) => (small ? 1.0e6 : 2.1e6), SHOWN = (small) => (small ? 2.4e6 : 5.4e6), SETTLED = 28, DRAW = 'disegno';

export function create({ renderer, small, reduced: calm = false, base }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.08, 150), dir = `${base}scenes/forest/`; scene.matrixWorldAutoUpdate = false;
  const fog = createFog(small),
    light = createLight(),
    ntex = { value: noiseTexture() },
    flyer = { value: new THREE.Vector4(0, 9, 0, 0.2) },
    shade = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -50, 0, 0.1)) };
  // qui la luce non cambia con lo scorrimento: le ombre del bosco si disegnano una volta sola
  setLight(light, dayAt('bosco', 0.5)); light.uSunDir.value.copy(SUN);
  const sun = createSun(scene, small), picture = createPicture({ scene, camera, sun, small, fog, light, ntex });
  const AIR = `${fog.glsl} vec3 air(vec3 c,vec3 w,float z){ vec4 m=haze(gl_FragCoord.xy,length(w-cameraPosition)); vec3 v=grade(m.rgb/max(1.-m.a,.02)); float vig=mix(.62,1.,smoothstep(1.3,.38,length((gl_FragCoord.xy/res-.5)*vec2(1.2,1.05)))); return mix(c,v,(1.-m.a)*.45)/vig; }`;
  const route = createRoute(ROUTE), head = pace(route), look = { route, near: 5.4, size: 0.27, uniforms: { ...light, ...fog.uniforms }, airGLSL: AIR };
  const thread = createThread({ ...look, segments: 700 }), plane = createPlane({ ...look, mark: '0.', material: { transparent: false, blending: THREE.NoBlending } });
  thread.object.renderOrder = 90; plane.object.renderOrder = 91; scene.add(thread.object, plane.object);

  const wing = { p: plane.object.position, k: 0.9 },
    maps = [ntex.value],
    A3 = new THREE.Vector3(),
    H3 = new THREE.Vector3(),
    seen = new THREE.Vector2(),
    area = new THREE.Vector2(),
    size = new THREE.Vector2();
  let gone = false, woods = null, birds, leaves, touch, zoo, work = null, oldp = 0, shots = 0, still = null, wide = 1, high = 1, sized = '';

  // le altre scene non usano le ombre di Three.js: si accendono solo mentre si disegna il bosco
  const withShadows = (fn) => {
    const s = renderer.shadowMap, old = [s.enabled, s.type, s.autoUpdate], screen = renderer.getRenderTarget();
    Object.assign(s, { enabled: true, type: THREE.PCFSoftShadowMap, autoUpdate: false });
    try { return fn(); } finally { [s.enabled, s.type, s.autoUpdate] = old; renderer.setRenderTarget(screen); }
  };
  // costruendo, ogni pochi millisecondi si lascia spazio alla pagina
  const pause = createPause(() => { if (gone) throw new Error('bosco chiuso durante il caricamento'); });
  // W x H: quanto si disegna; il resto della definizione arriva dalla somma dei fotogrammi
  const measure = (o) => {
    const key = `${o.x} ${o.y}`; if (key === sized) return; sized = key; shots = 0;
    const top = wide * high * api.maxDpr ** 2, k = Math.min(1, Math.sqrt((DRAWN(small) * Math.min(1, (o.x * o.y) / top)) / (o.x * o.y)));
    picture.resize(Math.round(o.x * k), Math.round(o.y * k), o.x, o.y);
  };
  const place = (p, dt, time) => {
    light.t.value = time; eye(p, camera.position); aim(p, A3); const k = head(p), port = 1 - ss(camera.aspect, 0.5, 1.3);
    // in verticale lo sguardo segue l'aereo, o uscirebbe dai lati
    if (port > 0) { route.at(k, H3); A3.x = lerp(A3.x, lerp(A3.x, camera.position.x + (H3.x - camera.position.x) * (A3.z - camera.position.z) / (H3.z - camera.position.z), 0.8), port); }
    camera.lookAt(A3); camera.updateMatrixWorld(); woods.cull(camera.position.x, -camera.position.z);
    const f = { head: k, time, dt, reduced: calm, camera, height: picture.height() }; thread.update(f); plane.update(f); plane.object.updateMatrixWorld();
    touch.update(dt, time);
    if (!calm) for (const q of FLOCKS) if (oldp < q && p >= q && p - oldp < 0.1) (AHEAD.includes(q) ? birds.pass : birds.cross)(camera.position);
    oldp = p; birds.update(dt, time, camera.position); leaves.update(dt, time, camera.position, touch.hand, wing);
    zoo.update(dt, camera.position, WIND.gust.value.w > 0.5 && WIND.gust.value.y < 0.5, touch.hand); birds.object.updateMatrixWorld(); leaves.object.updateMatrixWorld();
    flyer.value.set(...plane.object.position, plane.object.scale.x * 1.05);
  };
  const paint = (r) => picture.render(r, plane.object.position, zoo.hops);

  // Tutto ciò che la prima volta è lento, a pezzi: immagini, forme, ombre, luce, passaggi finali.
  // DRAW: ha dato lavoro alla scheda grafica, per questo fotogramma basta così (il tempo speso qui non lo direbbe).
  function* prepare(r) {
    for (const t of maps) if (!t.userData.here) { yield* upload(r, t); yield; }   // le foto ci sono già
    if (!sized) { r.getSize(size); api.resize(size.x, size.y); measure(size.multiplyScalar(api.maxDpr).floor()); }
    const { target } = picture, all = scene.children.filter((o) => o.isMesh), was = all.map((o) => [o, o.visible, o.count]);
    target.scissor.set(0, 0, 1, 1); target.scissorTest = true;
    for (let i = 0; i < all.length;) {
      all.forEach((o) => { o.visible = false; });
      for (let load = 0; i < all.length && load < 40000; i++) {
        const o = all[i];
        o.visible = true;
        if (o.isInstancedMesh) o.count = Math.max(1, o.count);
        load += 1500 + o.geometry.attributes.position.count;
      }
      r.setRenderTarget(target); r.render(scene, camera); yield DRAW;
    }
    was.forEach(([o, visible, count]) => { o.visible = visible; if (o.isInstancedMesh) o.count = count; });
    place(0, 0.016, 0); woods.showAll(); r.shadowMap.needsUpdate = true; r.setRenderTarget(target); r.render(scene, camera); r.shadowMap.needsUpdate = false;
    target.scissor.set(0, 0, target.width, target.height); target.scissorTest = false; yield DRAW;
    for (const step of picture.bakeSteps(r)) { step(); yield DRAW; }
    place(0, 0.016, 0); paint(r); oldp = 0; picture.restart();
  }

  const api = {
    scene, camera, plane, thread, maxDpr: 2,
    // il bosco sa ricostruire più pixel di quanti ne disegna: può chiedere più definizione delle altre scene
    detail: small ? 2 / 1.75 : Math.sqrt(SHOWN(small) / 3.6e6),
    get life() { return { gust: WIND.gust.value.w, hand: WIND.hand.value.w, birds: birds.alive, ...zoo.info() }; },
    // con "riduci movimento" l'immagine è ferma, ma le servono alcuni disegni per diventare nitida
    get busy() { return calm && shots < SETTLED; },
    async load() {
      if (woods) return;
      const at = `${dir}${small ? 'small' : 'large'}/`, X = {}, skins = {}, repeats = (k) => !['fern', 'moss', 'twig'].includes(k), hold = (t) => { if (gone) t.dispose(); maps.push(t); return t; };
      // prima ciò che serve alle forme; le foto arrivano intanto, una dopo l'altra, e si aspettano solo alla fine
      const shapes = Promise.all([unzip(`${at}models.bin`), unzip(`${at}beasts.bin`), ...HEIGHTS.map((k) => relief(`${dir}${k}.avif`))]);
      IMAGES.forEach((k) => { X[k] = hold(texture(`${at}${k}.avif`, { srgb: !k.endsWith('_n'), repeat: repeats(k), small })); });
      SKINS.forEach((k) => { skins[k] = hold(texture(`${at}${k}.avif`, { srgb: true, repeat: false, small })); });
      const photos = (async () => { const calm = performance.now() + 6000, heavy = (t) => +(t.colorSpace === THREE.SRGBColorSpace); for (const t of [...Object.values(X), ...Object.values(skins)].sort((a, b) => heavy(a) - heavy(b))) { if (gone) return; await send(renderer, t, calm); } })(); photos.catch(() => {});
      const [models, herd, ...heights] = await shapes;
      await pause();
      const bodies = await createBodies(small ? BEASTS_SMALL : BEASTS_LARGE, herd, skins, pause); Object.values(bodies).forEach((b) => maps.push(b.modes)); await pause();
      const [mudH, litter, barkH, pineH] = heights, mat = createMat({ fog, flyer, ntex }), flock = flockMat(mat, bodies.sparrow); maps.push(flock.userData.beats);
      const grown = await growWoods({ scene, small, mat, maps: X, heights: { mudH, litter, barkH, pineH }, models: createModels(small ? MODELS_SMALL : MODELS_LARGE, models), beasts: shade, pause, camera });
      birds = createBirds({ geometry: bodies.sparrow.g, material: flock, trees: grown.trees, max: small ? 9 : 16, calm });
      leaves = createLeaves({ mat, ground: grown.ground, count: small ? 90 : 240, calm });
      await pause();
      touch = createTouch({ camera, calm, birds });
      scene.add(birds.object, leaves.object); zoo = createBeasts({ mat, bodies, scene, shade: shade.value, perches: grown.perches, calm }); await pause();
      scene.updateMatrixWorld(true); await pause();
      const how = { pause, around: withShadows, wait: false }, programs = await compileCalm(renderer, scene, camera, { ...how, to: picture.target });
      for (const [q, view, , to] of picture.passes()) (await compileCalm(renderer, q, view, { ...how, to })).forEach((x) => programs.add(x));
      await photos; await settle(programs, pause);
      if (gone) throw new Error('bosco chiuso durante il caricamento'); woods = grown;
    },
    resize(w, h) {
      wide = w; high = h; api.maxDpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(SHOWN(small) / (w * h)));
      camera.aspect = w / h; camera.fov = w > h ? 42 : 50; camera.updateProjectionMatrix();
    },
    warm(r) {
      work ??= prepare(r);
      const end = performance.now() + slot();
      return withShadows(() => { let s; do s = work.next(); while (!s.done && s.value !== DRAW && performance.now() < end); return s.done; });
    },
    // un clic o un tocco fermo alza una folata: foglie in aria, uccelli in fuga
    tap(x, y) { touch?.gust(x, y); },
    update({ p, dt, time, pointer }) {
      if (p !== still) { if (still === null || Math.abs(p - still) > 0.1) picture.restart(); still = p; shots = 0; }
      if (seen.distanceToSquared(pointer) > 1e-7) { seen.copy(pointer); touch.move(pointer.x, pointer.y); }
      place(clamp(p, 0, 1), dt, time);
    },
    render(r) { measure(r.getDrawingBufferSize(area)); shots++; withShadows(() => paint(r)); },
    // Uscendo il bosco resta pronto: si liberano solo le immagini di lavoro.
    sleep() { picture.rest(); sized = ''; still = null; },
    dispose() {
      gone = true; picture.dispose(); maps.forEach((t) => t.dispose()); thread.dispose(); plane.dispose(); sun.dispose();
      scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); o.dispose?.(); } });
    },
  };
  return api;
}
