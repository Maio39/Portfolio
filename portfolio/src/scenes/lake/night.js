import * as THREE from 'three';
import { FILM_GLSL, LAMP_GLSL, LIGHT_GLSL, NOISE_GLSL, finishGLSL } from '../../look/film';
import { wire } from '../../look/wire';
import { frameOn } from './frame';
import { STAMPS, drawPages } from './stamps';

// La notte: su una pietra accanto alla riva, una lanterna a petrolio e un passaporto aperto con un timbro per certificazione.
// Sta a sinistra delle pietre in equilibrio, fuori dall'inquadratura della meditazione.
const { degToRad } = THREE.MathUtils;
const YAW = degToRad(-35), HOME = new THREE.Vector3(-3.2, 0, 1.0), PAGE = [0.31, 0.435];   // una pagina: larghezza e altezza
const place = (side, ahead, y = 0) => new THREE.Vector3(HOME.x + Math.cos(YAW) * side - Math.sin(YAW) * ahead, y, HOME.z - Math.sin(YAW) * side - Math.cos(YAW) * ahead);
const stone = (side, ahead, y, size, turn, color, grain, flat = 0.35) => { const p = place(side, ahead); return { x: p.x, z: p.z, y, size, turn: YAW + turn, tilt: 0.01, color, grain, flat }; };
// la prima regge tutto, la seconda fa da schienale al passaporto, le altre sono attorno
export const TABLE = [
  stone(0, 0, -0.03, [0.98, 0.31, 0.66], 0.05, '#6f6a63', 0.7), stone(-0.22, 0.2, 0.36, [0.19, 0.17, 0.13], 0.5, '#4c4a4b', 1.6, 0.2),
  stone(1.05, 0.75, -0.02, [0.42, 0.17, 0.33], 1.1, '#5a5450', 0.8), stone(-1.25, 0.6, -0.03, [0.36, 0.14, 0.27], 2.2, '#55575a', 0.6),
];
const VIEWS = {
  wide: { ahead: 2.45, x: 0.4, y: -0.3, pitch: -0.1 }, wideNear: { ahead: 1.2, x: 0.42, y: 0, pitch: -0.5 },
  tall: { ahead: 2.75, x: 0, y: 0.16, pitch: -0.1 }, tallNear: { ahead: 1.6, x: 0, y: 0.15, pitch: -0.5 },
};
const FLAME = 0.172;                       // altezza della fiamma dentro la lanterna

const VERTEX = 'uniform float mir; varying vec3 nn,w; varying vec2 v; varying float z; void main(){ v=uv; nn=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p.y*=mir; p=viewMatrix*p; z=-p.z; gl_Position=projectionMatrix*p; }';
const HEAD = (airGLSL) => `varying vec3 nn,w; varying vec2 v; varying float z; uniform sampler2D page; uniform float shown,glow; uniform vec3 tint; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${LAMP_GLSL} ${finishGLSL(airGLSL)}`;
const FACE = (airGLSL, body) => `${HEAD(airGLSL)} void main(){ if(mir<0.&&w.y<0.) discard; vec3 N=normalize(nn), V=normalize(cameraPosition-w); if(dot(N,V)<0.) N=-N; vec3 sky=haze(vec3(N.x,.1,N.z-.001))*(.8+.5*N.y), c; ${body} gl_FragColor=vec4(finish(c,w,z),1.); }`;
const PAPER = `float fibre=(n(v*vec2(160.,420.))-.5)*.07+(n(v*vec2(620.,90.))-.5)*.05; vec3 p=vec3(.90,.84,.70); if(shown>.5) p=pow(texture2D(page,v).rgb,vec3(2.2)); p*=1.+fibre*smoothstep(4.,1.,z); c=p*(sky*.75+lamp(w,N,.7)*1.15);`;
const COVER = 'c=vec3(.16,.025,.022)*(sky*1.5+lamp(w,N,.2));';
// Metallo scuro, un po' ossidato: riflette il cielo e la propria fiamma.
const METAL = `vec3 L=uLamp.xyz-w; float d=length(L); L/=d; float wear=n(v*vec2(40.,14.))*.6+n(v*vec2(130.,60.))*.4; vec3 H=normalize(L+V); vec3 own=vec3(1.,.50,.17)*uLamp.w/(d*d*9.+.25);
  vec3 p=tint*(.55+.8*wear); c=p*sky*1.7+p*own*(max(dot(N,L),0.)*1.6+.10)+own*mix(tint,vec3(1.),.35)*pow(max(dot(N,H),0.),38.)*(1.2-.7*wear)+sky*pow(1.-max(dot(N,V),0.),3.)*.8;`;
const GLASS = (airGLSL) => `${HEAD(airGLSL)} void main(){ if(mir<0.&&w.y<0.) discard; vec3 N=normalize(nn), V=normalize(cameraPosition-w); float f=pow(1.-abs(dot(N,V)),2.4); vec3 c=vec3(1.,.52,.20)*uLamp.w*(.10+f*1.1)+haze(vec3(N.x,.1,N.z-.001))*f*2.; gl_FragColor=vec4(finish(c,w,z),clamp(.05+f*.75,0.,1.)); }`;
// Fiamma e alone guardano sempre chi guarda. L'alone è una sfumatura liscia, senza puntini.
const CARD = 'uniform float mir; uniform vec2 size; uniform vec4 uLamp; varying vec2 v; void main(){ v=position.xy*2.; vec4 p=viewMatrix*vec4(uLamp.x,uLamp.y*mir,uLamp.z,1.); p.xy+=position.xy*vec2(1.,mir)*size; gl_Position=projectionMatrix*p; }';
const FIRE = `varying vec2 v; uniform float lean; ${LIGHT_GLSL} uniform vec4 uLamp; ${FILM_GLSL} void main(){ float y=v.y*.5+.5, x=v.x-lean*y*y; float wd=.62*pow(max(y,0.),.45)*pow(max(1.-y,0.),.85)*1.6; float a=smoothstep(wd,wd*.45,abs(x))*smoothstep(0.,.06,y); vec3 c=mix(vec3(1.,.42,.09),vec3(1.,.80,.42),smoothstep(wd,0.,abs(x)))*mix(.5,1.,smoothstep(.0,.35,y)); c=mix(c,vec3(.12,.25,.8),smoothstep(.16,.0,y)*.7)*uLamp.w*11.*uExposure; if(mir>0.) c=tone(c); gl_FragColor=vec4(c,a*min(uLamp.w*2.,1.)); }`;
const HALO = `varying vec2 v; ${LIGHT_GLSL} uniform vec4 uLamp; ${FILM_GLSL} void main(){ float r=length(v); float a=pow(max(1.-r,0.),2.); vec3 c=vec3(1.,.50,.19)*(a*.05+pow(a,5.)*.5)*uLamp.w*1.6; if(mir>0.) c=pow(c,vec3(1./1.35))*.8+(grain(vec3(floor(gl_FragCoord.xy),1.))-.5)*.008*smoothstep(0.,.02,a); gl_FragColor=vec4(max(c,0.),1.); }`;

const lathe = (pts) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 40);
// due pagine appena arcuate verso la piega
const sheet = (grow, back) => { const g = new THREE.PlaneGeometry(PAGE[0] * 2 + grow, PAGE[1] + grow, 48, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = Math.min(1, Math.abs(q.getX(i)) / PAGE[0]); q.setZ(i, 0.018 * Math.sin(Math.min(1, x * 1.25) * 2.2) * (1 - 0.25 * x) + back); } g.computeVertexNormals(); return g; };

export function createNight({ uniforms, airGLSL, renderer }) {
  const trash = [], keep = (x) => { trash.push(x); return x; }, own = { page: { value: null }, shown: { value: 0 } };
  const paint = (body, tint, side = THREE.DoubleSide) => keep(new THREE.ShaderMaterial({ side, uniforms: { ...uniforms, ...own, tint: { value: new THREE.Color(tint) } }, vertexShader: VERTEX, fragmentShader: FACE(airGLSL, body) }));
  const mesh = (g, m, to, order = 0) => { const o = new THREE.Mesh(keep(g), m); o.frustumCulled = false; o.renderOrder = order; to?.add(o); return o; };

  const lantern = new THREE.Group(), iron = paint(METAL, '#4a3b2a'), brass = paint(METAL, '#8a6430');
  mesh(lathe([[0, 0], [0.104, 0], [0.112, 0.01], [0.113, 0.05], [0.106, 0.066], [0.07, 0.082], [0.052, 0.088]]), iron, lantern);
  mesh(lathe([[0.052, 0.084], [0.058, 0.096], [0.058, 0.108], [0.05, 0.116], [0.024, 0.124], [0.017, 0.142], [0, 0.142]]), brass, lantern);
  mesh(lathe([[0.05, 0.288], [0.064, 0.286], [0.067, 0.296], [0.052, 0.312], [0.043, 0.335], [0.06, 0.346], [0.058, 0.356], [0.03, 0.374], [0, 0.378]]), iron, lantern);
  for (const s of [-1, 1]) mesh(wire([[s * 0.1, 0.055, 0], [s * 0.128, 0.09, 0], [s * 0.136, 0.17, 0], [s * 0.13, 0.27, 0], [s * 0.1, 0.33, 0], [s * 0.05, 0.342, 0]], 0.0085), iron, lantern);
  mesh(wire([[-0.135, 0.25, 0], [-0.142, 0.33, 0.03], [-0.09, 0.45, 0.075], [0, 0.488, 0.09], [0.09, 0.45, 0.075], [0.142, 0.33, 0.03], [0.135, 0.25, 0]], 0.0038), iron, lantern);
  for (const y of [0.165, 0.24]) mesh(new THREE.TorusGeometry(0.0835, 0.0022, 6, 48).rotateX(Math.PI / 2).translate(0, y, 0), iron, lantern);
  const clear = (o) => keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o }));
  const glass = mesh(lathe([[0.048, 0.112], [0.066, 0.135], [0.079, 0.17], [0.081, 0.2], [0.074, 0.24], [0.056, 0.275], [0.05, 0.29]]), clear({ uniforms: { ...uniforms }, vertexShader: VERTEX, fragmentShader: GLASS(airGLSL) }), null, 8);
  const card = (size, fragmentShader, blending, extra = {}) => mesh(new THREE.PlaneGeometry(1, 1), clear({ uniforms: { ...uniforms, size: { value: new THREE.Vector2(...size) }, ...extra }, vertexShader: CARD, fragmentShader, blending, side: THREE.DoubleSide }));
  const lean = { value: 0 }, flame = card([0.046, 0.088], FIRE, THREE.NormalBlending, { lean }), halo = card([1.25, 1.25], HALO, THREE.AdditiveBlending);

  const book = new THREE.Group(), pages = mesh(sheet(0, 0), paint(PAPER, '#fff'), book); mesh(sheet(0.016, -0.007), paint(COVER, '#fff'), book); mesh(sheet(0.002, -0.0035), paint(PAPER.replace('shown>.5', 'false'), '#fff'), book);
  const lamp = uniforms.uLamp.value, objects = [lantern, book, flame, glass, halo], orders = [0, 0, 7, 8, 9];
  const M = new THREE.Matrix4(), O = new THREE.Vector3(), R = new THREE.Vector3(), heart = place(0.04, 0, 0.52), spot = new THREE.Vector3(), wick = new THREE.Vector3();
  // da vicino si guarda verso il timbro, tenendo in vista tutto il passaporto
  const centre = (i) => spot.set(STAMPS[i].at[0] * PAGE[0] * 0.25, STAMPS[i].at[1] * PAGE[1] * 0.12, 0.02).applyMatrix4(book.matrixWorld);

  const api = {
    objects, orders, book, lantern,
    // appoggia le cose sulla pietra vera: top(x, z) è la sua altezza in quel punto
    settle(top = () => 0.27) {
      const a = place(0.42, -0.1), b = place(-0.2, -0.1); a.y = top(a.x, a.z) - 0.006; lantern.position.copy(a); glass.position.copy(a); lantern.rotation.y = glass.rotation.y = YAW + 0.35;
      const lift = 0.95; book.rotation.set(-(Math.PI / 2 - lift), YAW + 0.2, 0, 'YXZ'); book.position.copy(b); book.position.y = top(b.x, b.z) + Math.sin(lift) * PAGE[1] / 2 + 0.004;
      [lantern, glass, book].forEach((o) => o.updateMatrixWorld(true)); wick.copy(a); wick.y += FLAME + 0.012; lamp.set(wick.x, wick.y, wick.z, lamp.w);
      uniforms.uPage.value.copy(book.matrixWorld).multiply(M.makeScale(PAGE[0], PAGE[1] / 2, 1)).invert();
    },
    async load(pause) {
      const work = drawPages(); let step = work.next(); while (!step.done) { await pause(); step = work.next(); }
      const image = step.value; if (!image) return;             // senza disegno restano le pagine bianche: i nomi sono nei testi
      const t = keep(new THREE.CanvasTexture(image)); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; renderer.initTexture?.(t); own.page.value = t; own.shown.value = 1;
    },
    show(on) { objects.forEach((o) => { o.visible = on; }); },
    view(id, shape, camera, out) {
      const i = STAMPS.findIndex((s) => s.id === id);
      const v = VIEWS[shape], near = VIEWS[`${shape}Near`], lift = shape === 'tall' ? Math.max(0, camera.aspect - 0.47) * 1.3 : 0;   // sui telefoni corti i testi salgono, e la scena con loro
      return i < 0 ? frameOn(heart, { ...v, y: v.y + lift }, YAW, camera, out) : frameOn(centre(i), { ...near, y: near.y + lift * 0.5, ahead: near.ahead + lift * 5 }, YAW + 0.08, camera, out);
    },
    // il timbro più vicino al punto toccato sul passaporto, oppure null
    hit(x, y, camera) {
      M.copy(book.matrixWorld).invert(); O.copy(camera.position).applyMatrix4(M); R.set(x, y, 0.5).unproject(camera).applyMatrix4(M).sub(O); const k = -O.z / R.z, u = (O.x + R.x * k) / PAGE[0], v = (O.y + R.y * k) / (PAGE[1] / 2);
      if (k <= 0 || Math.abs(u) > 1.05 || Math.abs(v) > 1.05) return null;
      return STAMPS.reduce((a, b) => (Math.hypot(a.at[0] - u, a.at[1] - v) < Math.hypot(b.at[0] - u, b.at[1] - v) ? a : b)).id;
    },
    // lit: quanto è accesa (0..1). La fiamma respira piano, senza sfarfallare.
    update({ lit, time, reduced }) {
      const life = reduced ? 0 : 1, sway = life * (Math.sin(time * 2.1) * 0.5 + Math.sin(time * 3.7 + 1) * 0.3 + Math.sin(time * 7.3) * 0.12);
      lamp.w = lit * (1 + 0.05 * sway); lean.value = 0.16 * sway; lamp.x = wick.x + 0.002 * sway;
    },
    dispose() { trash.splice(0).forEach((x) => x.dispose()); },
  };
  api.settle(); pages.name = 'pagine'; return api;
}
