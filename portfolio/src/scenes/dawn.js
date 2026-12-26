import * as THREE from 'three';
import { createLight, setLight } from '../look/day';
import { FILM_GLSL, LIGHT_GLSL, NOISE_GLSL } from '../look/film';
import { createRoute } from '../look/flight';
import { createPlane } from '../look/plane';
import { createThread } from '../look/thread';

// Alba: una foto di pini nella nebbia, ricostruita in profondità. Filo e aereo passano tra gli alberi veri.
const { clamp, lerp, smoothstep: ss } = THREE.MathUtils;
export const FILES = (small) => ({ photo: `photo-${small ? '2k' : '4k'}.jpg`, matte: `matte-${small ? '2k' : '4k'}.webp`, fog: 'fog.jpg', depth: 'depth.bin' });

// Geometria della ripresa, misurata dal movimento del drone: focale, inclinazione, altezza.
const F = 2059, KD = 196, PITCH = 0.3142, H = 3.162, TV = 540 / F, TH = 960 / F, CP = Math.cos(PITCH), SP = Math.sin(PITCH), W = 385, HH = 217;
const SUN = new THREE.Vector3(-0.2, 0.3, -1).normalize(), NEAR = 5;
// L'ultimo tratto resta a destra e si perde nella foschia: nel bosco l'aereo rientra da lì.
const ROUTE = [[2.1, 0.1, 3.7], [1.4, 0.3, 4.3], [0.8, 0.5, 5.0], [0.34, 0.66, 5.7], [0.02, 0.7, 6.5], [-0.34, 0.55, 7.5], [-0.78, 0.34, 8.5], [-0.62, 0.24, 9.3], [0.0, 0.25, 9.5], [0.75, 0.27, 9.0], [1.45, 0.25, 8.85], [2.1, 0.33, 9.1], [2.5, 0.5, 10.0], [2.42, 0.6, 11.0], [2.2, 0.56, 12.0], [2.0, 0.4, 12.9], [1.85, 0.22, 13.6]].map(([x, y, z]) => [x, y, -z]);

const MIST = `uniform sampler2D fog,tr; uniform vec2 sunAt; uniform float asp,end;
  float soft(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.4+3.)*.15; }
  float bank(vec2 q,float t){ vec2 s=q*vec2(.42,.62)+vec2(-t*.05,t*.018); return smoothstep(.42,.82,soft(s+.5*n(s*1.7+t*.03))); }
  vec3 leaving(){ return pow(uVeil,vec3(1./2.2)); }`;
// L'aria davanti a filo e aereo: la nebbia della foto in quel punto, più fitta in basso e lontano.
const AIR = `${MIST}
  vec3 plate(vec3 w){ vec3 d=w-vec3(0.,${H},0.); float z=-d.z*${CP.toFixed(5)}-d.y*${SP.toFixed(5)}, y=d.y*${CP.toFixed(5)}-d.z*${SP.toFixed(5)}; return texture2D(fog,clamp(vec2(.5+d.x/z/${(2 * TH).toFixed(5)},.5+y/z/${(2 * TV).toFixed(5)}),.02,.98)).rgb; }
  vec3 air(vec3 c,vec3 w,float z){ float o=texture2D(tr,gl_FragCoord.xy/res).r; float k=smoothstep(.85,.0,w.y)*(.12+.6*bank(w.xz,t))*(1.-.9*o)+smoothstep(5.,24.,z)*.5+smoothstep(.3,-.05,w.y)*.55; return mix(mix(c,plate(w)*1.05,clamp(k,0.,.97)),leaving(),end*.25); }`;
const PHOTO = (alpha) => `varying vec2 v; varying vec3 w; uniform sampler2D photo,matte; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${MIST}
  void main(){ vec2 u=gl_FragCoord.xy/res; vec3 c=texture2D(photo,v).rgb, B=texture2D(fog,v).rgb, o=texture2D(tr,u).rgb; float m=texture2D(matte,v).r;
    float low=smoothstep(.90,.70,v.y), b=bank(w.xz-o.gb*1.1,t)*low*(1.-.95*o.r);                       // banchi di nebbia che scorrono sul terreno
    float tall=smoothstep(1.15,.05,w.y); c=mix(c,B*1.10,b*(.10+.58*m*tall));                            // velano e svelano i pini
    vec2 s=u-sunAt; s.x*=asp; float an=atan(s.x,-s.y), ray=n(vec2(an*15.+t*.07,t*.05))*.65+n(vec2(an*37.-t*.05,4.))*.35; c+=B*(ray-.47)*.42*(1.-.8*m)*smoothstep(.99,.80,v.y)*smoothstep(.0,.55,v.y+.25);
    c=mix(c,c*vec3(1.18,1.08,.96)+vec3(.10,.055,.015),o.r*.75);                                         // dove passi si apre e si scalda
    c=pow(max(c,0.),vec3(.97,1.0,1.04))*1.05; c=mix(c,leaving(),end*smoothstep(1.05,.0,u.y+(.5-n(vec2(u.x*3.*asp+t*.05,t*.06)))*.5)*.6);
    gl_FragColor=vec4(film(c,u,t),${alpha}); }`;

// La foto diventa un rilievo: ogni punto alla sua distanza vera.
function relief(disp) {
  const P = new Float32Array(W * HH * 3), uv = new Float32Array(W * HH * 2), ix = new Uint32Array((W - 1) * (HH - 1) * 6), g = new THREE.BufferGeometry();
  for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, z = KD / (5 + (disp[k] / 65535) * 35); let a = (i / (W - 1) - 0.5) * 2 * TH, b = (0.5 - j / (HH - 1)) * 2 * TV;
    if (i === 0 || i === W - 1) a *= 1.35; if (j === HH - 1) b *= 1.4; if (j === 0) b *= 1.12;       // margine oltre il bordo
    const x = a * z, y = b * z; P.set([x, H + y * CP - z * SP, -(z * CP + y * SP)], k * 3); uv.set([i / (W - 1), 1 - j / (HH - 1)], k * 2);
  }
  let q = 0; for (let j = 0; j < HH - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, c = a + W; ix.set([a, c, a + 1, a + 1, c, c + 1], q); q += 6; }   // dall'orizzonte verso di noi
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  return g;
}

export function create({ renderer, small, base }) {
  const light = createLight(); light.uSunDir.value.copy(SUN);
  const uni = { ...light, photo: { value: null }, matte: { value: null }, fog: { value: null }, tr: { value: null }, sunAt: { value: new THREE.Vector2(0.33, 1.2) }, asp: { value: 1 }, end: { value: 0 } };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.3, 90); camera.rotation.order = 'YXZ';
  const geometry = new THREE.BufferGeometry(), trash = [], heavy = [], keep = (x) => { trash.push(x); return x; };
  const free = () => { heavy.splice(0).forEach((x) => x.dispose()); uni.photo.value = uni.matte.value = uni.fog.value = null; };
  let relief3 = null, height = 1, yaw = null, gone = false;

  // scia del cursore nella nebbia
  const target = () => keep(new THREE.WebGLRenderTarget(160, 90, { type: THREE.HalfFloatType, depthBuffer: false })); let A = target(), B = target();
  const ptr = { value: new THREE.Vector2(0.5, 0.5) }, vel = { value: new THREE.Vector2() }, gust = { value: 0 }, was = new THREE.Vector2(0.5, 0.5);
  const trail = keep(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: null }, ptr, vel, gust, asp: uni.asp, dt: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D a; uniform vec2 ptr,vel; uniform float gust,asp,dt;
    void main(){ vec3 o=texture2D(a,u).rgb; o=texture2D(a,u-o.gb*dt*.35).rgb; vec2 e=vec2(1./160.,1./90.); o=mix(o,(texture2D(a,u+vec2(e.x,0.)).rgb+texture2D(a,u-vec2(e.x,0.)).rgb+texture2D(a,u+vec2(0.,e.y)).rgb+texture2D(a,u-vec2(0.,e.y)).rgb)*.25,.22);
      o*=vec3(exp(-dt*.42),vec2(exp(-dt*1.1))); vec2 d=(u-ptr)*vec2(asp,1.); float k=exp(-dot(d,d)*42.)*min(1.,gust)*dt; o.r=min(1.,o.r+k*7.); o.gb=clamp(o.gb+vel*k*5.,-1.,1.); gl_FragColor=vec4(o,1.); }` }));
  const wind = new THREE.Scene(), flat = new THREE.Camera(), quad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), trail); quad.frustumCulled = false; wind.add(quad);

  const photo = (alpha, order, o) => { const m = new THREE.Mesh(geometry, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uni, vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: PHOTO(alpha), ...o }))); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const mark = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp };
  const route = createRoute(ROUTE), look = { route, near: NEAR, airGLSL: AIR, uniforms: uni, material: mark };
  const thread = createThread({ ...look, segments: 320 }), plane = createPlane(look);
  const layers = [photo('1.', 0, { depthTest: false }),
    // i pini ridisegnati solo dove c'è il filo o l'aereo, e solo se più vicini: così i rami veri li coprono
    photo('smoothstep(.10,.55,m*(1.-.6*b))', 3, { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 1 })];
  thread.object.renderOrder = 1; plane.object.renderOrder = 2; scene.add(thread.object, plane.object);

  // pulviscolo dorato, del colore del sole
  const count = small ? 140 : 320, at = new Float32Array(count * 3), seed = new Float32Array(count), rr = (a, b) => a + Math.random() * (b - a), motes = keep(new THREE.BufferGeometry());
  for (let i = 0; i < count; i++) { at.set([rr(-3, 3), rr(0.3, 2.4), rr(-9, -2)], i * 3); seed[i] = rr(0, 6.3); }
  motes.setAttribute('position', new THREE.BufferAttribute(at, 3)); motes.setAttribute('s', new THREE.BufferAttribute(seed, 1));
  const size = { value: 1 }, dust = new THREE.Points(motes, keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { t: light.t, uSun: light.uSun, k: size, c: { value: camera.position } },
    vertexShader: 'attribute float s; uniform float t,k; uniform vec3 c; varying float o; void main(){ vec3 q=position; q.x+=sin(t*.25+s*3.)*.2; q.y+=sin(t*.19+s*5.)*.15; q.x=mod(q.x-c.x+3.,6.)-3.+c.x; q.z=-mod(-(q.z-c.z)-2.,7.)-2.+c.z; o=.2+.8*pow(.5+.5*sin(t*.8+s*9.),3.); vec4 m=viewMatrix*vec4(q,1.); gl_PointSize=k*(5.+5.*fract(s*7.))/-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'varying float o; uniform vec3 uSun; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(pow(uSun,vec3(1./2.2))*smoothstep(.5,0.,d)*o*.5,1.); }' })));
  dust.frustumCulled = false; dust.renderOrder = 4; scene.add(dust);

  const V = new THREE.Vector3(), HP = new THREE.Vector3();
  const file = async (name) => { const r = await fetch(`${base}scenes/dawn/${name}`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; };
  const texture = async (name) => {
    const image = await createImageBitmap(await (await file(name)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const x = new THREE.Texture(image); x.flipY = false; x.colorSpace = THREE.NoColorSpace; x.anisotropy = 4; x.needsUpdate = true;
    heavy.push(x, { dispose: () => image.close() }); if (!gone) renderer.initTexture(x);
    return x;
  };

  return {
    camera, plane, thread,
    async load() {
      const f = FILES(small), maps = uni.photo.value ? [uni.photo, uni.matte, uni.fog].map((x) => x.value) : [f.photo, f.matte, f.fog].map(texture);
      const [shape, ...images] = await Promise.all([relief3 ? null : file(f.depth).then((r) => r.arrayBuffer()), ...maps]);
      [uni.photo.value, uni.matte.value, uni.fog.value] = images;
      uni.tr.value = A.texture; trail.uniforms.a.value = B.texture;
      if (shape) { relief3 = keep(relief(new Uint16Array(shape))); layers.forEach((m) => { m.geometry = relief3; }); }
      if (gone) return;
      // la scia si disegna in un'immagine a parte: va preparata con quella destinazione, o si ricompila al primo uso
      const screen = renderer.getRenderTarget(); renderer.setRenderTarget(B); const ready = renderer.compileAsync(wind, flat); renderer.setRenderTarget(screen);
      await Promise.all([ready, renderer.compileAsync(scene, camera)]);
    },
    resize(w, h) { height = h; camera.aspect = uni.asp.value = w / h; },
    update({ p, dt, time, pointer, reduced, day }) {
      const life = reduced ? 0 : 1, k = ss(p, 0, 1), head = lerp(0.17, 0.984, ss(p, -0.14, 0.97) * 1.03 - 0.03), port = 1 - ss(camera.aspect, 0.5, 1.3);
      setLight(light, day); light.t.value = time; uni.end.value = ss(p, 0.86, 1);
      // il cursore: posizione, e quanto velocemente muove l'aria
      ptr.value.set(pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5); const fade = Math.exp(-dt * 1.5), dx = ptr.value.x - was.x, dy = ptr.value.y - was.y; was.copy(ptr.value);
      vel.value.set(clamp((vel.value.x + dx * 5) * fade, -1.4, 1.4), clamp((vel.value.y + dy * 5) * fade, -1.4, 1.4)); gust.value = life * Math.min(1.5, (gust.value + Math.hypot(dx, dy) * 3.6) * fade); trail.uniforms.dt.value = dt;
      // telecamera: scivola di lato, avanza e scende sulla nebbia, sempre dentro la foto
      route.at(head, HP);
      camera.position.set(lerp(-0.14, 0.34, k) + life * pointer.x * 0.11, H - 0.62 * k + life * (pointer.y * 0.05 + Math.sin(time * 0.4) * 0.012), -1.9 * p);
      const tv = Math.min(TV, TH / camera.aspect) * 0.885, want = -Math.atan((HP.x - camera.position.x) / (camera.position.z - HP.z)) * port, lim = Math.max(0, Math.atan(TH) - Math.atan(tv * camera.aspect) - 0.03);
      yaw = yaw === null || reduced ? want : lerp(yaw, want, 1 - Math.exp(-dt * 3)); camera.rotation.set(-(PITCH - 0.02 * k), clamp(yaw, -lim, lim), 0);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tv)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      V.copy(SUN).multiplyScalar(60).add(camera.position).project(camera); uni.sunAt.value.set(V.x * 0.5 + 0.5, Math.max(1.08, V.y * 0.5 + 0.5));
      const f = { head, time, dt, reduced, camera, height }; thread.update(f); plane.update(f);
    },
    render(r) {
      r.getDrawingBufferSize(light.res.value); size.value = light.res.value.y / 420;
      trail.uniforms.a.value = A.texture; r.setRenderTarget(B); r.render(wind, flat); [A, B] = [B, A]; uni.tr.value = A.texture;
      r.setRenderTarget(null); r.render(scene, camera);
    },
    // Uscendo il rilievo resta (3 MB): ricaricarlo può bloccare la pagina. Il computer tiene anche la foto (circa 50 MB), il telefono la libera.
    sleep() { if (small) free(); yaw = null; },
    get relief() { return relief3; },
    dispose() { gone = true; free(); thread.dispose(); plane.dispose(); geometry.dispose(); trash.forEach((x) => x.dispose()); },
  };
}
