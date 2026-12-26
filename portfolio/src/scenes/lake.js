import * as THREE from 'three';
import { focus } from '../engine/focus';
import { createLight, setLight } from '../look/day';
import { DONE_GLSL, FILM_GLSL, LAMP_GLSL, LIGHT_GLSL, NOISE_GLSL } from '../look/film';
import { createRoute, extendRoute } from '../look/flight';
import { createPlane } from '../look/plane';
import { createRidges } from '../look/ridges';
import { SKY_GLSL, createSky } from '../look/sky';
import { bakeStone, createStones, rock, shore, stoneColor, stoneMaterial, stoneUniforms } from '../look/stone';
import { createThread } from '../look/thread';
import { TABLE, createNight } from './lake/night';
import { ISLETS, createPrints } from './lake/prints';

// Il lago: pietre in equilibrio, montagne nella foschia, acqua che riflette tutto.
// 0-.4 luce dorata (progetti), .4-.8 tramonto (meditazione), .8-1 notte (contatti).
const { clamp, lerp, smoothstep: ss } = THREE.MathUtils;
const RINGS = 5, NEAR = 4.2, SX = 1, SZ = -0.9;
const pile = (x, z, size, turn, tilt, color, grain, flat, on = true) => ({ x: x + SX, z: z + SZ, y: 0.06, size, turn, tilt, color, grain, flat, on });
const lone = (x, z, size, turn, tilt, color, grain, flat, y) => ({ x, z, y, size, turn, tilt, color, grain, flat });
const STONES = [
  pile(0, 0, [1.06, 0.36, 0.80], 0.25, 0.02, '#6f6a63', 0.7, 0.35, false), pile(0.06, 0.02, [0.60, 0.215, 0.50], 1.2, -0.05, '#55575a', 0.5, 0.2),
  pile(-0.05, 0, [0.43, 0.20, 0.37], 0.4, 0.07, '#94897b', 1.0, 0.25), pile(0.04, 0.01, [0.335, 0.125, 0.28], 2.1, -0.06, '#4c4a4b', 1.6, 0.15), pile(-0.015, 0, [0.19, 0.145, 0.165], 0.9, 0.10, '#a39888', 0.9, 0.2),
  lone(1.15, -3.3, [0.5, 0.17, 0.36], 0.9, 0.03, '#5d5a56', 0.6, 0.3, 0.01), lone(-2.6, -4.6, [0.66, 0.24, 0.46], 0.7, 0.03, '#66615a', 0.7, 0.3, 0.03), lone(2.42, -1.55, [0.48, 0.24, 0.40], 2.2, -0.05, '#5a5450', 0.8, 0.3, 0.02),
  lone(2.28, -0.42, [0.27, 0.15, 0.22], 0.6, 0.06, '#8b8072', 1.0, 0.2, 0), lone(-1.75, -5.3, [0.34, 0.15, 0.28], 1.6, 0, '#4f4e4f', 0.6, 0.2, 0), lone(3.9, -5, [0.95, 0.40, 0.7], 0.4, 0.04, '#625c56', 0.7, 0.35, 0.05), lone(-0.18, -1.75, [0.27, 0.12, 0.22], 2.6, 0.03, '#7a7065', 0.9, 0.2, -0.01),
  ...ISLETS, ...TABLE,
];
const TABLE_AT = STONES.length - TABLE.length;
const PEBBLES = ['#5b5955', '#7d7468', '#46474a', '#94897b', '#75604f', '#565b5d', '#a39a8c'];
// dalla riva lontana, attorno alle pietre, fino all'acqua
const ROUTE = [[-7.5, 2.6, -46], [-5, 2.2, -34], [-1.2, 1.9, -24], [2.2, 1.7, -15], [3.6, 1.5, -8.5], [3, 1.25, -3.8], [1.7, 1.12, -2.05], [0.3, 1.02, -1.75], [-0.28, 0.9, -0.95], [0.25, 0.74, -0.02], [1.25, 0.6, 0.04], [1.62, 0.44, 0.16], [1.2, 0.26, 0.38], [0.5, 0.1, 0.36], [0.02, 0.035, 0.12], [-0.38, 0.07, -0.18]];
// di notte l'aereo riparte dall'acqua e sale verso le stelle, sempre più lontano
const LEAVING = [[-0.38, 0.07, -0.18], [-0.74, 0.12, -0.44], [-0.98, 0.32, -0.92], [-0.62, 0.85, -2.1], [0.69, 1.65, -4.28], [2.72, 2.6, -7.74]];
const calm = (p) => (p - 0.4) / 0.4;       // 0..1 dentro la meditazione
// A che punto del percorso è l'aereo: lontano durante i progetti, posato a tre quinti della meditazione.
export const FLIGHT = (p) => (p < 0.4 ? lerp(0.02, 0.139, p / 0.4) : lerp(0.12, 1, ss(calm(p), -0.06, 0.6)));

const AIR = `${SKY_GLSL} uniform vec3 uEye; vec3 air(vec3 c,vec3 w,float z){ return mix(c,tone(haze(normalize(w-uEye))*uExposure),smoothstep(6.,60.,z)*.78); }`;
const WATER = `varying vec3 w; uniform sampler2D refl; uniform vec3 uEye; uniform vec4 rings[${RINGS}]; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${SKY_GLSL} ${LAMP_GLSL}
  vec2 grad(vec2 p,float e){ float a=n(p); return vec2(n(p+vec2(e,0.))-a,n(p+vec2(0.,e))-a)/e; }
  void main(){ vec3 V=uEye-w; float ds=length(V); V/=ds; vec2 p=w.xz;
    vec2 g=grad(p*vec2(.55,1.1)+vec2(t*.10,t*.16),.05)*.020+grad(p*vec2(1.7,3.4)+vec2(-t*.21,t*.30),.05)*.013*exp(-ds*.05)+grad(p*vec2(6.,9.)+vec2(t*.5,-t*.35),.08)*.006*exp(-ds*.22);
    g*=mix(1.,.35,uBreath)*(.45+1.1*smoothstep(.35,.7,n(p*vec2(.10,.22)+t*.03)));                         // respirando l'acqua si calma
    for(int i=0;i<${RINGS};i++){ vec4 r=rings[i]; float a=t-r.z; if(a>0.&&a<9.){ vec2 q=p-r.xy; float l=length(q), c=.52*a, e=exp(-pow((l-c*.8)/(.16+.20*a),2.))*r.w*exp(-a*.38)/(1.+l*.5); g+=q/max(l,.03)*cos((l-c)*20.)*e*.16; } }
    vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec2 u=gl_FragCoord.xy/res, o=vec2(-g.x*1.2,-g.y*2.2)/(1.+ds*.20);
    vec3 c=(texture2D(refl,u+o).rgb*.5+texture2D(refl,u+o*1.7).rgb*.25+texture2D(refl,u+o*.45).rgb*.25)/uExposure;
    vec3 rf=reflect(-V,N); rf.y=abs(rf.y); c+=uSun*vec3(1.,1.32,1.5)*pow(max(dot(rf,uSunDir),0.),260.)*2.6*(1.-uNight)*(1.+.8*uBreath)*smoothstep(.0,.05,uSunDir.y);
    if(uLamp.w>.001){ vec3 l=uLamp.xyz-w; float d2=dot(l,l); c+=vec3(1.,.50,.17)*uLamp.w*pow(max(dot(rf,l/sqrt(d2)),0.),70.)*.5/(1.+d2*.12)+lamp(w,N,.2)*vec3(.030,.034,.030); }   // la lanterna sull'acqua
    float F=.03+.97*pow(1.-max(dot(N,V),0.),3.6); c=mix(c,haze(-V)*1.02,smoothstep(20.,60.,ds)*.96); F=mix(clamp(F*1.25+.10,0.,1.),1.,smoothstep(3.5,11.,ds));
    gl_FragColor=vec4(done(c),F*smoothstep(0.,1.,ds)); }`;

const pause = () => new Promise((r) => { setTimeout(r); });

// I progetti (0-.4): prima Lollo, poi Casa del Pane, infine si scivola verso le pietre. SWAP è il passaggio dall'una all'altra.
const SWAP = [0.165, 0.235], LEAVE = [0.325, 0.43];
const VIEWS = {
  wide: [{ ahead: 4.2, x: 0.27, y: 0.22, turn: 0.1, pitch: -0.04 }, { ahead: 3.8, x: 0.3, y: 0.22, turn: 0.4, pitch: -0.04 }], tall: [{ ahead: 4.15, x: 0, y: 0.3, turn: 0.75, pitch: -0.06 }, { ahead: 4.15, x: 0, y: 0.3, turn: 0.8, pitch: -0.06 }],
  wideNear: { ahead: 2.75, x: 0.33, y: 0.08, turn: 0.95, pitch: -0.05 }, tallNear: { ahead: 3.42, x: 0, y: 0.3, turn: 1, pitch: -0.04 },
};
// La notte (.8-1): dalle pietre in equilibrio ci si sposta alla lanterna.
const ARRIVE = [0.8, 0.895];
const pose = () => ({ at: new THREE.Vector3(), turn: new THREE.Euler(), yaw: 0, pitch: 0 });
const blend = (a, b, k) => { a.at.lerp(b.at, k); a.yaw = lerp(a.yaw, b.yaw, k); a.pitch = lerp(a.pitch, b.pitch, k); return a; };

export function create({ renderer, small, reduced: still = false, base = '/' }) {
  const light = createLight(), uni = { ...light, ...stoneUniforms(), refl: { value: null }, rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) } };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200); camera.rotation.order = 'YXZ';
  const trash = [], keep = (x) => { trash.push(x); return x; };
  // prima le cose piene e vicine, poi cielo e montagne, poi l'acqua: così non si calcola ciò che resta nascosto
  const add = (object, order) => { object.frustumCulled = false; object.renderOrder = order; scene.add(object); return object; };
  const mesh = (g, m, order) => add(new THREE.Mesh(keep(g), keep(m)), order);
  const mirror = keep(new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType })); uni.refl.value = mirror.texture;

  const sky = keep(createSky({ uniforms: uni })), ridges = keep(createRidges({ uniforms: uni })); add(sky.object, 2); add(ridges.object, 3);
  const water = mesh(new THREE.PlaneGeometry(320, 70).rotateX(-Math.PI / 2).translate(0, 0, -29), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uni, vertexShader: 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: WATER }), 4);
  const route = extendRoute(createRoute(ROUTE), LEAVING), look = { route, near: NEAR, airGLSL: AIR, uniforms: uni }, thread = keep(createThread(look)), plane = keep(createPlane(look));
  add(thread.object, 5); add(plane.object, 6);
  const prints = keep(createPrints({ uniforms: uni, airGLSL: AIR, renderer, near: NEAR })); prints.objects.forEach((o) => add(o, o.isMesh ? 5 : 0));
  const night = keep(createNight({ uniforms: uni, airGLSL: AIR, renderer })); night.objects.forEach((o, i) => add(o, night.orders[i]));
  const wet = [water];                     // ciò che non si vede nel riflesso

  // ciottoli e fondale della riva, sempre uguali a ogni visita
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
  function pebbles(geometry, n) {
    const ic = new Float32Array(n * 3), ik = new Float32Array(n * 4), m = new THREE.InstancedMesh(keep(geometry), keep(stoneMaterial(uni, { instanced: true })), n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const z = rr(-1, small ? 4.3 : 3), x = small ? rr(-0.9, 2.2) : rr(-2.6, 2.6), s = 0.035 + 0.1 * rnd() ** 2.2;
      o.position.set(x, shore(z, x) + s * 0.22, z); o.rotation.set(rr(-0.3, 0.3), rr(0, 6.3), rr(-0.3, 0.3)); o.scale.set(s * rr(0.9, 1.4), s * rr(0.45, 0.75), s * rr(0.8, 1.15)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      stoneColor(PEBBLES[Math.floor(rnd() * 7)], c).toArray(ic, i * 3); ik.set([1.6, rnd(), 20 + rnd() * 9, 1], i * 4);
    }
    geometry.setAttribute('ic', new THREE.InstancedBufferAttribute(ic, 3)); geometry.setAttribute('ik', new THREE.InstancedBufferAttribute(ik, 4));
    keep(m); wet.push(add(m, 0));
  }
  function bed() {
    const g = new THREE.PlaneGeometry(9, 9, 60, 60).rotateX(-Math.PI / 2), q = g.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, shore(q.getZ(i) - 0.6, q.getX(i)) - 0.012);
    for (let i = 0; i < q.count; i++) { if (Math.abs(q.getX(i)) > 4.4) q.setX(i, Math.sign(q.getX(i)) * 90); if (q.getZ(i) < -4.4) q.setZ(i, -40); }
    g.translate(0, 0, -0.6); g.computeVertexNormals(); wet.push(mesh(g, stoneMaterial(uni, { color: '#4a443d', look: [0.8, 0.8, 50, 1] }), 1));
  }

  const now = pose(), next = pose(), close = pose(); let nearer = 0, chosen = 0, hung = true, moved = 0, dark = false, closer = 0, stampId = null;
  let gone = false, built = false, height = 1, turn = 0, landed = null, before = 0, let3 = true, lastMove = -9, warmed = 0;
  const ray = new THREE.Vector3(), eye = uni.uEye.value, seen = new THREE.Vector2(9, 9);
  const ring = (x, z, strength) => { if (!still) uni.rings.value[turn++ % RINGS].set(x, z, light.t.value, strength); };
  // dove si tocca l'acqua: [x, z, distanza], oppure null se si tocca il cielo
  const onWater = (x, y) => { ray.set(x, y, 0.5).unproject(camera).sub(camera.position).normalize(); if (ray.y > -0.02) return null; const k = -camera.position.y / ray.y; return [camera.position.x + ray.x * k, camera.position.z + ray.z * k, k]; };

  function lookAtPrints({ p, dt, life, pointer, time, reduced }) {
    const shape = camera.aspect < 0.9 ? 'tall' : 'wide', pick = typeof focus.value === 'number' ? focus.value : null, go = ss(p, ...LEAVE), i = reduced ? 0 : ss(p, ...SWAP);
    // chi scorre via lascia la stampa che stava guardando
    if (pick === null) moved = p; else { chosen = pick; if (Math.abs(p - moved) > 0.03 || go > 0) focus.set(null); }
    const want = pick === null ? 0 : 1; nearer = reduced ? want : nearer + (want - nearer) * (1 - Math.exp(-dt * 3.2));
    blend(prints.view(0, VIEWS[shape][0], camera, now), prints.view(1, VIEWS[shape][1], camera, next), i); blend(now, prints.view(chosen, VIEWS[`${shape}Near`], camera, close), nearer);
    now.at.x += life * (pointer.x * 0.1 + (0.5 - ss(p, 0, 0.17)) * 0.25); now.at.y += life * (pointer.y * 0.04 + Math.sin(time * 0.35) * 0.008);
    next.at.copy(camera.position); next.yaw = 0; next.pitch = camera.rotation.x; const z = lerp(now.at.z, next.at.z, go ** 3); blend(now, next, go); now.at.z = z;   // di lato sull'acqua, poi indietro verso la riva
    camera.position.copy(now.at); camera.rotation.set(now.pitch, now.yaw, 0);
  }

  // dalla meditazione alla lanterna; toccando un timbro ci si china sul passaporto
  function lookAtNight({ p, dt, life, pointer, time, reduced }) {
    const shape = camera.aspect < 0.9 ? 'tall' : 'wide', go = ss(p, ...ARRIVE), pick = typeof focus.value === 'string' ? focus.value : null;
    if (pick === null) moved = p; else { stampId = pick; if (Math.abs(p - moved) > 0.03) focus.set(null); }
    const want = pick === null ? 0 : 1; closer = reduced ? want : closer + (want - closer) * (1 - Math.exp(-dt * 3.2));
    night.view(null, shape, camera, next); next.at.x += life * pointer.x * 0.08; next.at.y += life * (pointer.y * 0.04 + Math.sin(time * 0.35) * 0.006); if (stampId) blend(next, night.view(stampId, shape, camera, close), closer);
    now.at.copy(camera.position); now.yaw = 0; now.pitch = camera.rotation.x; blend(now, next, go);
    camera.position.copy(now.at); camera.rotation.set(now.pitch, now.yaw, 0);
  }

  return {
    scene, camera, plane, thread, prints, night, uniforms: uni,
    maxDpr: 1.5,
    async load() {
      if (built) return;
      const images = prints.load(base), table = [], stone = keep(await bakeStone(renderer, small ? 1024 : 2048)); if (gone) { stone.dispose(); return; }
      uni.stone.value = stone.grain; uni.stoneN.value = stone.bump;
      // un pezzo alla volta, così intanto la pagina resta fluida
      for (const o of createStones({ defs: STONES, uniforms: uni })) { keep(o.geometry); keep(o.material); add(o, 0); table.push(o); await pause(); if (gone) { trash.splice(0).forEach((x) => x.dispose()); return; } }
      // lanterna e passaporto si appoggiano sulla forma vera della pietra
      const [slab, rest] = table.slice(TABLE_AT), drop = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0)), top = (x, z) => { drop.ray.origin.set(x, 3, z); return drop.intersectObject(slab)[0]?.point.y ?? 0.27; };
      rest.position.y = top(rest.position.x, rest.position.z) + 0.1; rest.updateMatrixWorld(); night.settle(top); await pause(); await night.load(pause); if (gone) return;
      const n = small ? 320 : 380, detail = small ? 4 : 5; pebbles(rock(3.3, 0.4, 0.08, detail), n); await pause(); if (gone) return;
      pebbles(rock(5.9, 0.6, 0.11, detail), n); bed(); await images; if (gone) return; built = true;
      // riflesso e schermo sono due destinazioni diverse: si preparano entrambe
      const screen = renderer.getRenderTarget(); renderer.setRenderTarget(mirror); const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(screen);
      await Promise.all([ready, renderer.compileAsync(scene, camera)]);
    },
    // il lago si disegna due volte (c'è il riflesso): tetto ai pixel, non solo alla densità
    resize(w, h) { height = h; camera.aspect = w / h; this.maxDpr = small ? 1.75 : clamp(Math.sqrt(2.6e6 / (w * h)), 0.85, 1.5); },
    // Il primo disegno di ogni materiale è lento: si fa in anticipo, un oggetto per fotogramma, in un angolo invisibile.
    // Va chiamata prima di disegnare la scena in vista. Restituisce true quando ha finito.
    warm(r) {
      const list = scene.children, n = warmed >> 1, o = list[n]; if (!o) return true;
      list.forEach((x) => { x.visible = x === o; }); r.setScissorTest(true); r.setScissor(0, 0, 1, 1);
      if (warmed % 2 || o !== water) { r.setRenderTarget(warmed % 2 ? null : mirror); r.render(scene, camera); }   // l'acqua non sta nel suo riflesso
      r.setRenderTarget(null); r.setScissorTest(false);
      list.forEach((x) => { x.visible = true; }); warmed++;
      return false;
    },
    tap(x, y) {
      const i = hung ? prints.hit(x, y, camera) : -1; if (i >= 0) { prints.push(i, -1.1); focus.set(focus.value === i ? null : i); return; }
      const id = dark ? night.hit(x, y, camera) : null; if (id) { focus.set(focus.value === id ? null : id); return; }
      if (focus.value !== null) { focus.set(null); return; }
      const q = onWater(x, y); if (q && q[2] < 20) ring(q[0], q[1], 1);
    },
    update({ p, dt, time, pointer, reduced, day, breath = 0 }) {
      const life = reduced ? 0 : 1, m = calm(p), k = ss(m, 0, 0.75), out = clamp(-m, 0, 1), port = 1 - ss(camera.aspect, 0.5, 1.3), b = breath * breath * (3 - 2 * breath);
      setLight(light, day); light.t.value = time; light.uBreath.value = b;
      light.uSunDir.value.set(lerp(-0.13, 0.05, port), Math.tan(THREE.MathUtils.degToRad(day.sunElevation)), -1).normalize();
      // telecamera: si avvicina piano alle pietre; tenendo il respiro si china appena
      camera.position.set(lerp(-0.05, 0.12, k) + port * 0.33 + life * pointer.x * 0.14, lerp(1, 0.86, k) + out * 0.22 + life * (pointer.y * 0.05 + Math.sin(time * 0.35) * 0.008 + b * 0.05), lerp(4.5, 3.75, k) + port * 1.55 + out * 0.7 - life * b * 0.16);
      camera.rotation.set(lerp(-0.045, -0.075, k) + port * 0.125, 0, 0); camera.fov = lerp(38, 57, port);
      hung = p < LEAVE[1]; prints.show(hung); if (hung) lookAtPrints({ p, dt, life, pointer, time, reduced }); 
      dark = p > ARRIVE[0]; night.show(dark); night.update({ lit: ss(p, 0.8, 0.86), time, reduced }); if (dark) lookAtNight({ p, dt, life, pointer, time, reduced });
      if (focus.value !== null && !hung && !dark) focus.set(null);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.update(camera); if (hung) prints.update({ time, dt, reduced, camera, height });
      // volo e atterraggio
      const away = clamp((p - 0.83) / 0.17, 0, 1), rest = ss(m, 0.52, 0.62) * (1 - ss(away, 0, 0.12)), f = { head: away > 0 ? route.on(away * away * (3 - 2 * away) * 0.5 + away * 0.5) : route.paced(FLIGHT(p)), time, dt, reduced, rest, camera, height }; thread.update(f); plane.update(f);
      if (rest > 0.95 && landed === false) ring(-0.46, -0.24, 1.2);
      if (away > 0.06 && landed) ring(-0.5, -0.27, 1);          // e un altro cerchio quando riparte
      if (rest > 0.95) landed = true; else if (rest < 0.5 || landed === null) landed = false;
      // lasciando andare il respiro parte un cerchio dalle pietre
      if (breath < before && let3 && before > 0.12) { ring(SX, SZ + 0.2, 0.7 + before); let3 = false; } else if (breath > before) let3 = true;
      before = breath;
      // il cursore increspa l'acqua
      if (life && time - lastMove > 0.42 && seen.distanceTo(pointer) > 0.03) { const q = seen.x < 9 && onWater(pointer.x, pointer.y); if (q && q[2] < 16) ring(q[0], q[1], 0.35); lastMove = time; seen.copy(pointer); }
    },
    render(r) {
      const size = r.getDrawingBufferSize(light.res.value); mirror.setSize(Math.ceil(size.x * 0.42), Math.ceil(size.y * 0.42));
      wet.forEach((o) => { o.visible = false; }); light.mir.value = -1; eye.copy(camera.position); eye.y *= -1; r.setRenderTarget(mirror); r.render(scene, camera);
      wet.forEach((o) => { o.visible = true; }); light.mir.value = 1; eye.copy(camera.position); r.setRenderTarget(null); r.render(scene, camera);
    },
    // Le forme sono piccole e costose da rifare: uscendo si tengono. Sul telefono si libera solo lo specchio.
    sleep() { if (small) mirror.setSize(2, 2); before = 0; focus.set(null); },
    dispose() { gone = true; trash.splice(0).forEach((x) => x.dispose()); },
  };
}
