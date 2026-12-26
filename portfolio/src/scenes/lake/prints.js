import * as THREE from 'three';
import { FILM_GLSL, LIGHT_GLSL, NOISE_GLSL, finishGLSL } from '../../look/film';
import { createRoute, floatAt } from '../../look/flight';
import { createThread } from '../../look/thread';

// I progetti: stampe di carta appese al filo rosso, teso fra tre pali piantati su due isolotti.
// L'angolo delle stampe è lontano dalle pietre in equilibrio: dalla meditazione non si vede.
const { clamp, degToRad, lerp } = THREE.MathUtils;
const YAW = degToRad(12), HOME = new THREE.Vector2(14, -1.5), WIDTH = 1.6, EDGE = 0.05, FOOT = 0.09;
// da "di lato, in avanti" rispetto a chi guarda, a posizione nel lago
const place = (side, ahead, y = 0) => new THREE.Vector3(HOME.x + Math.cos(YAW) * side - Math.sin(YAW) * ahead, y, HOME.y - Math.sin(YAW) * side - Math.cos(YAW) * ahead);
const POSTS = [place(-2.5, 3.4, 1.62), place(1.62, 5.25, 1.66), place(4.35, 6.85, 1.6)];
export const PRINTS = [{ file: 'lollo.webp', shape: 1000 / 1600, span: 0, at: 0.69 }, { file: 'casadelpane.webp', shape: 816 / 1600, span: 1, at: 0.5 }];
const SAG = 0.13, GRIP = 0.4;                   // quanto cede il filo; dove stanno le mollette, dal centro della stampa

const onLine = (span, k, out = new THREE.Vector3()) => { out.lerpVectors(POSTS[span], POSTS[span + 1], k); out.y -= SAG * 4 * k * (1 - k); return out; };
const LINE = [0, 1].flatMap((s) => Array.from({ length: s ? 13 : 12 }, (_, i) => onLine(s, i / 12).toArray()));

// Gli isolotti e i sassi attorno ai pali, nel formato delle altre pietre del lago.
const stone = (side, ahead, y, size, turn, color, grain) => { const p = place(side, ahead); return { x: p.x, z: p.z, y, size, turn, tilt: 0.03, color, grain, flat: 0.35 }; };
export const ISLETS = [
  stone(1.7, 5.4, -0.02, [0.92, 0.27, 0.62], 0.5, '#625c56', 0.7), stone(2.5, 5.0, 0, [0.4, 0.17, 0.32], 1.7, '#7a7065', 0.9), stone(1.0, 5.75, 0, [0.3, 0.14, 0.25], 2.4, '#55575a', 0.6),
  stone(4.4, 7.0, -0.02, [1.05, 0.3, 0.7], 2.6, '#66615a', 0.7), stone(3.4, 7.3, 0, [0.36, 0.16, 0.3], 0.4, '#4f4e4f', 0.6), stone(-2.65, 3.45, -0.04, [0.6, 0.2, 0.45], 1.1, '#5a5450', 0.8),
];

const VERTEX = `uniform float mir,bend; varying vec3 nn,w; varying vec2 v; varying float z;
  void main(){ v=uv; float d=1.-uv.y; vec3 q=position; q.z+=bend*d*d+.012*sin(uv.x*6.28)*d; vec3 m=normalize(vec3(-.012*6.28*cos(uv.x*6.28)*d/${WIDTH.toFixed(2)},2.*bend*d,1.)); nn=normalize(mat3(modelMatrix)*(normal.z>.5?m:normal)); vec4 p=modelMatrix*vec4(q,1.); w=p.xyz; p.y*=mir; p=viewMatrix*p; z=-p.z; gl_Position=projectionMatrix*p; }`;
const FACE = (airGLSL, body) => `varying vec3 nn,w; varying vec2 v; varying float z; uniform sampler2D shot; uniform vec2 size; uniform float shown,span; uniform vec3 tint; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${finishGLSL(airGLSL)}
  void main(){ if(mir<0.&&w.y<0.) discard; vec3 N=normalize(nn), V=normalize(cameraPosition-w); bool back=dot(N,V)<0.; if(back) N=-N; vec3 c; ${body} gl_FragColor=vec4(finish(c,w,z),1.); }`;
// Il sole è dietro: la carta lo lascia passare, e la foto si vede in controluce come su un foglio vero.
const PAPER = `vec2 m=v*size; float fibre=(n(m*vec2(60.,310.))-.5)*.07+(n(m*vec2(420.,90.))-.5)*.05; vec3 p=vec3(.80,.757,.655)*(1.+fibre*smoothstep(9.,2.5,z));
  vec2 a=vec2(${EDGE},${FOOT}), b=size-vec2(${EDGE}), e=smoothstep(a-.0012,a+.0012,m)*(1.-smoothstep(b-.0012,b+.0012,m)); float inside=e.x*e.y; if(back) inside=0.;
  vec3 photo=pow(texture2D(shot,(m-a)/(b-a)).rgb,vec3(2.2))*1.12+.004; p=mix(p,photo*p*1.27,inside*shown);
  float through=max(dot(-N,uSunDir),0.); vec3 sky=mix(vec3(dot(uHaze,vec3(.333))),uHaze,.35)*1.5+.34; c=p*(sky*(.86+.14*N.y)+uSun*(.22+through*.55+max(dot(N,uSunDir),0.)));
  c*=mix(.66,1.,inside*shown);   // il margine, in controluce, è più scuro della nebbia
  c*=1.-.22*smoothstep(.10,.0,size.y-m.y)*smoothstep(.03,.0,abs(abs(m.x-size.x*.5)-size.x*${GRIP}));`;
// Legno stato all'acqua: venature lungo il palo, crepe scure, base bagnata.
const WOOD = `vec2 q=vec2(v.x,v.y*span); float g=n(q*vec2(26.,5.))*.6+n(q*vec2(70.,11.))*.4, crack=smoothstep(.30,.20,n(q*vec2(38.,2.6)+9.)); vec3 p=tint*(.55+.9*g)*(1.-.6*crack); p*=mix(.38,1.,smoothstep(.02,.2,w.y+.05*g));
  c=p*(mix(vec3(dot(uHaze,vec3(.333))),uHaze,.5)*(.9+.35*N.y)+.16+uSun*(max(dot(N,uSunDir),0.)*2.6+.9*pow(1.-max(dot(N,V),0.),3.)));`;

export function createPrints({ uniforms, airGLSL, renderer, near }) {
  const trash = [], keep = (x) => { trash.push(x); return x; }, route = createRoute(LINE, 600);
  const line = keep(createThread({ route, near, airGLSL, uniforms, segments: 180 }));
  const pegs = keep(new THREE.BoxGeometry(0.022, 0.1, 0.034)), timber = (color, long) => keep(new THREE.ShaderMaterial({ uniforms: { ...uniforms, bend: { value: 0 }, tint: { value: new THREE.Color(color) }, span: { value: long } }, vertexShader: VERTEX, fragmentShader: FACE(airGLSL, WOOD) })), pine = timber('#a58058', 0.3), driftwood = timber('#6b5a49', 2);
  const sheets = PRINTS.map((d, i) => {
    const w = WIDTH, h = (w - 2 * EDGE) * d.shape + EDGE + FOOT, own = { shot: { value: null }, shown: { value: 0 }, size: { value: new THREE.Vector2(w, h) }, bend: { value: 0 } };
    const sheet = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h, 12, 12).translate(0, -h / 2, 0)), keep(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...uniforms, ...own }, vertexShader: VERTEX, fragmentShader: FACE(airGLSL, PAPER) })));
    // appesa in due punti del filo: larga come la corda tra le mollette
    const length = POSTS[d.span].distanceTo(POSTS[d.span + 1]), step = (w * GRIP) / length, a = onLine(d.span, d.at - step), b = onLine(d.span, d.at + step), group = new THREE.Group();
    group.position.addVectors(a, b).multiplyScalar(0.5); const flat = Math.atan2(-(b.z - a.z), b.x - a.x); group.rotation.set(0, flat, Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)), 'YXZ');
    const swing = new THREE.Group(); group.add(swing); swing.add(sheet); sheet.position.y = -0.022;
    for (const s of [-1, 1]) { const peg = new THREE.Mesh(pegs, pine); peg.position.set(s * w * GRIP, -0.016, 0); peg.rotation.z = s * 0.05; peg.frustumCulled = false; swing.add(peg); }
    sheet.frustumCulled = false; group.updateMatrixWorld(true);
    return { group, swing, own, w, h, yaw: flat, home: group.position.clone(), k: (d.span + d.at) / 2, centre: new THREE.Vector3(0, -h / 2, 0).applyMatrix4(group.matrixWorld), angle: 0, speed: 0, seed: i * 2.3 };
  });
  const posts = new THREE.Group(), post = keep(new THREE.CylinderGeometry(0.03, 0.042, 2.3, 20, 1).translate(0, -1.06, 0));
  POSTS.forEach((p, i) => { const o = new THREE.Mesh(post, driftwood); o.position.copy(p); o.rotation.set(0.03 * (i - 1), i * 2, [0.045, -0.02, -0.05][i]); o.frustumCulled = false; posts.add(o); });

  const V = new THREE.Vector3(), R = new THREE.Vector3(), O = new THREE.Vector3(), M = new THREE.Matrix4(), f = { head: 1, time: 0, reduced: false };
  const objects = [posts, ...sheets.map((s) => s.group), line.object];
  const api = {
    objects, sheets,
    async load(base) {
      await Promise.all(PRINTS.map(async ({ file }, i) => {
        try {
          const r = await fetch(`${base}assets/${file}`); if (!r.ok) throw new Error(`${file}: ${r.status}`);
          const image = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = keep(new THREE.Texture(image));
          t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; renderer.initTexture?.(t);
          sheets[i].own.shot.value = t; sheets[i].own.shown.value = 1;
        } catch (error) { console.warn('Stampa senza immagine', error); }     // resta un foglio bianco: nome e testo sono nella pagina
      }));
    },
    show(on) { objects.forEach((o) => { o.visible = on; }); },
    // telecamera per guardare la stampa i: distanza, dove cade sullo schermo (-1..1) e quanto girarsi verso di lei
    view(i, { ahead, x, y, turn, pitch }, camera, out) {
      const s = sheets[i], yaw = lerp(YAW, s.yaw, turn), tall = Math.tan(degToRad(camera.fov) / 2) * ahead, wide = tall * camera.aspect;
      out.yaw = yaw; out.pitch = pitch; out.at.set(x * wide, y * tall, -ahead).applyEuler(out.turn.set(pitch, yaw, 0, 'YXZ')).negate().add(s.centre); return out;
    },
    push(i, force) { sheets[i].speed += force; },
    // quale stampa c'è sotto il punto dello schermo, oppure -1
    hit(x, y, camera) {
      let best = -1, near = 1e9;
      sheets.forEach((s, i) => {
        M.copy(s.swing.matrixWorld).invert(); O.copy(camera.position).applyMatrix4(M); R.set(x, y, 0.5).unproject(camera).applyMatrix4(M).sub(O); const k = -O.z / R.z;
        if (k > 0 && k < near && Math.abs(O.x + R.x * k) < s.w / 2 && O.y + R.y * k < 0.03 && O.y + R.y * k > -s.h) { best = i; near = k; }
      });
      return best;
    },
    update({ time, dt, reduced, camera, height }) {
      f.time = time; f.reduced = reduced;
      line.update({ ...f, rest: 0, camera, height });
      sheets.forEach((s) => {
        // un pendolo vero: brezza, spinta di chi tocca, e l'aria che lo frena
        const breeze = reduced ? 0 : 0.045 * Math.sin(time * 0.8 + s.seed) + 0.025 * Math.sin(time * 1.9 + s.seed * 3);
        if (reduced) { s.angle = 0; s.speed = 0; } else for (let n = 0, h = Math.min(dt, 0.1) / 3; n < 3; n++) { s.speed += ((breeze - s.angle) * 13 - s.speed * 1.1) * h; s.angle = clamp(s.angle + s.speed * h, -0.7, 0.7); }
        s.swing.rotation.x = s.angle; s.own.bend.value = 0.02 - clamp(s.speed * 0.05, -0.07, 0.07);
        floatAt(route, s.k, f, V); route.at(s.k, R); s.group.position.copy(s.home).add(V.sub(R)); s.group.updateMatrixWorld(true);
      });
    },
    dispose() { trash.splice(0).forEach((x) => x.dispose()); },
  };
  return api;
}
