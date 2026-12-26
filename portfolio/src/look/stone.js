import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DONE_GLSL, FILM_GLSL, LAMP_GLSL, LIGHT_GLSL } from './film';
import { SKY_GLSL } from './sky';

// La pietra comune a cresta, isole, meditazione e notte: trama minerale, forma, pile in equilibrio.
const NE = 7;                              // pietre che fanno ombra alle altre
const { smoothstep } = THREE.MathUtils;

const GRAIN = `varying vec2 u; float h(vec2 p,float P){ p=mod(p,P); return fract(sin(dot(p,vec2(127.1,311.7))+P)*43758.5); } float n(vec2 p,float P){ p*=P; vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i,P),h(i+vec2(1,0),P),f.x),mix(h(i+vec2(0,1),P),h(i+vec2(1,1),P),f.x),f.y); }
 float cell(vec2 p,float P){ p*=P; vec2 i=floor(p),f=fract(p); float d=9.; for(int x=-1;x<2;x++) for(int y=-1;y<2;y++){ vec2 g=vec2(x,y); vec2 o=vec2(h(i+g,P),h(i+g+17.,P)); d=min(d,length(g+o-f)); } return d; }
 void main(){ float blot=n(u,5.)*.5+n(u,11.)*.3+n(u,23.)*.2, mid=n(u,37.)*.5+n(u,71.)*.3+n(u,139.)*.2, fine=n(u,211.)*.6+n(u,409.)*.4; float pit=smoothstep(.30,.10,cell(u,46.))*step(.55,h(floor(u*46.),46.)); float gr=smoothstep(.42,.18,cell(u,150.)); float vein=smoothstep(.40,.16,cell(u+.37,97.))*step(.35,h(floor(u*97.),97.));
  gl_FragColor=vec4(clamp(.5+.32*(mid-.5)+.30*(fine-.5)-.30*pit,0.,1.),gr,blot,vein); }`;
const BUMP = (size) => `varying vec2 u; uniform sampler2D a; void main(){ float e=1./${size}.; float x=texture2D(a,u+vec2(e,0.)).r-texture2D(a,u-vec2(e,0.)).r, y=texture2D(a,u+vec2(0.,e)).r-texture2D(a,u-vec2(0.,e)).r; gl_FragColor=vec4(normalize(vec3(-x*2.6,-y*2.6,1.))*.5+.5,1.); }`;
export const STONE_GLSL = ` vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
 void main(){ vec3 g=normalize(N), V=normalize(uEye-w); vec3 b=pow(abs(g),vec3(5.)); b/=b.x+b.y+b.z; float sc=K.x; vec3 p=L*sc+K.z*7.3;
  // trama vista da tre lati: si leggono solo quelli che contano in quel punto
  vec3 dx=dFdx(p), dy=dFdy(p), m=vec3(0.); vec4 a=vec4(0.); b=max(b-.04,0.); b/=b.x+b.y+b.z;
  if(b.x>0.){ a+=textureGrad(stone,p.zy,dx.zy,dy.zy)*b.x; vec3 q=textureGrad(stoneN,p.zy,dx.zy,dy.zy).xyz*2.-1.; m+=vec3(0.,q.y,q.x)*b.x; }
  if(b.y>0.){ a+=textureGrad(stone,p.xz,dx.xz,dy.xz)*b.y; vec3 q=textureGrad(stoneN,p.xz,dx.xz,dy.xz).xyz*2.-1.; m+=vec3(q.x,0.,q.y)*b.y; }
  if(b.z>0.){ a+=textureGrad(stone,p.xy,dx.xy,dy.xy)*b.z; vec3 q=textureGrad(stoneN,p.xy,dx.xy,dy.xy).xyz*2.-1.; m+=vec3(q.x,q.y,0.)*b.z; }
  vec3 n=normalize(m+g*1.55);
  float wet=smoothstep(.13+.10*(a.b-.5),.02,w.y)*K.w; vec3 al=C*(.55+.9*a.b)*(.72+.56*a.r); float lay=L.y+.22*L.x+.05*sin(L.x*5.+K.z)+.05*(a.b-.5); al*=.86+.28*smoothstep(-.3,.3,sin(lay*26.+K.z*4.+3.*a.b)); al=mix(al,al*1.7+.05,a.g*K.y*.75); al=mix(al,al*.38,a.a*K.y*.70);
  float qz=smoothstep(.013,.004,abs(lay-.035+.030*(a.b-.5)+.014*(a.r-.5)))*step(1.5,K.y)+smoothstep(.007,.002,abs(lay+.045))*step(1.5,K.y); al=mix(al,vec3(.34,.31,.27)*(.45+1.1*a.r)*(1.-.45*a.a),min(qz,1.)*(.55+.4*a.b)); al*=1.45;
#ifdef PAINT
  // segnavia dato a pennello: due tratti larghi, uno bianco e uno rosso, storti e consumati dove la pietra è ruvida
  { vec2 q=L.xy-vec2(.0,.02); q=vec2(q.x,q.y-.09*sin(K.z*2.3)*q.x+.25*q.x*q.x); float soft=.0025+fwidth(L.y)*.8, hair=.5+.5*sin(q.y*520.+K.z*9.+3.*sin(q.x*14.+K.z)), end=.098+.012*sin(q.y*95.+K.z*3.)+.016*hair;
    float edge=.0045*sin(q.x*46.+K.z*5.)+.003*sin(q.x*113.+K.z), a1=abs(q.y-.034-edge)-.0275, a2=abs(q.y+.028+edge*.8)-.0285, e1=abs(q.x+.012)-end, e2=abs(q.x-.010)-end*.94;
    float face=smoothstep(.05,.30,L.z/length(L)), worn=face*(1.-.85*smoothstep(.10,.75,a.a))*(1.-.55*smoothstep(.55,.30,a.r))*mix(1.,.55+.45*hair,smoothstep(-.05,.0,max(e1,e2)));
    al=mix(al,vec3(.46,.44,.39)*(.60+.75*a.r),smoothstep(soft,-soft,max(a1,e1))*worn); al=mix(al,paint*(.55+.75*a.r),smoothstep(soft,-soft,max(a2,e2))*worn); }
#endif
  al*=mix(1.,.42,wet); float ro=mix(.62-.18*a.g,.16,wet);
  float ao=1., sh=1.; for(int i=0;i<${NE};i++){ vec3 c=El[i].xyz; if(Er[i].x<.001) continue; vec3 o=rot(Eq[i],w-c)/Er[i].xyz, gn=normalize(rot(Eq[i],g)*Er[i].xyz); float r=length(o); if(abs(El[i].w-K.z)<.01) continue;
    float cosn=max(dot(gn,-o)/r,0.); ao*=1.-clamp(cosn/(r*r),0.,1.)*.92; vec3 rd=rot(Eq[i],uSunDir)/Er[i].xyz; float ld=length(rd); rd/=ld; float bb=dot(o,rd), hh=r*r-bb*bb; if(bb<0.) sh*=smoothstep(.86,1.25,sqrt(max(hh,0.))); }
  ao*=mix(.45,1.,smoothstep(-.02,.22,w.y+g.y*.05)); vec3 sc3=uSun*2.7*smoothstep(-.02,.05,uSunDir.y)*(1.+.35*uBreath);
  float up=n.y*.5+.5; vec3 amb=mix(haze(vec3(n.x,0.,n.z+.001))*.74,sky(normalize(vec3(n.x*.5,.75,n.z*.5)),1.)*1.25+sky(normalize(vec3(n.x,.18,n.z)),1.)*.42,up); vec3 dif=amb*2.15*ao+sc3*max(dot(n,uSunDir),0.)*sh+uSun*pow(max(.5+.5*dot(n,uSunDir),0.),4.)*.42*ao*(1.-.6*uNight);
  vec3 rf=reflect(-V,n); float nv=max(dot(n,V),0.), F=(.04+(1.-.04)*pow(1.-nv,5.)*(1.-ro*.75)); vec3 sp=(rf.y>0.?sky(rf,mix(.55,1.,ro)):haze(rf)*.45)*F*mix(ao,1.,.25); vec3 hv=normalize(V+uSunDir); float al2=ro*ro; float nh=max(dot(n,hv),0.); float D=al2*al2/pow(nh*nh*(al2*al2-1.)+1.,2.); sp+=sc3*sh*max(dot(n,uSunDir),0.)*min(D*.05*(.04+.96*pow(1.-max(dot(V,hv),0.),5.))*8.,3.);
  dif+=lamp(w,n,.08)*ao; if(uLamp.w>.001){ vec3 lv=uLamp.xyz-w; float ld=length(lv); sp+=vec3(1.,.50,.17)*uLamp.w*pow(max(dot(n,normalize(lv/ld+V)),0.),mix(90.,18.,ro))*.10*(1.-ro*.6)/(ld*ld+.06)*smoothstep(.34,.66,length(lv.xz)/ld); }
  vec3 c=al*dif+sp; if(w.y<0.&&K.w>.5){ float dp=exp(w.y*3.4)*smoothstep(-3.,-.6,w.z); c=mix(vec3(.050,.050,.050)*(1.-.6*uNight),c*vec3(.62,.66,.60),dp); } gl_FragColor=vec4(done(c),1.); }`;

// Niente "discard" qui: impedirebbe alla scheda grafica di saltare le pietre coperte da altre.
// La trama si calcola una volta sulla scheda grafica: nessun file da scaricare.
const SLICES = 8, nextFrame = () => new Promise((r) => { const late = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(late); setTimeout(r); }); });
export async function bakeStone(renderer, size) {
  const target = () => new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const grain = target(), bump = target(), eye = new THREE.Camera(), scene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; scene.add(quad);
  for (const [fragmentShader, uniforms, to] of [[GRAIN, {}, grain], [BUMP(size), { a: { value: grain.texture } }, bump]]) {
    quad.material = new THREE.ShaderMaterial({ depthTest: false, uniforms, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader });
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(to); const ready = renderer.compileAsync(scene, eye); renderer.setRenderTarget(was); await ready;
    // a fette, una per fotogramma: tutta insieme terrebbe occupata la scheda grafica per un decimo di secondo
    for (let i = 0, tall = size / SLICES; i < SLICES; i++) { to.scissor.set(0, i * tall, size, tall); to.scissorTest = true; renderer.setRenderTarget(to); renderer.render(scene, eye); renderer.setRenderTarget(null); await nextFrame(); }
    to.scissorTest = false; quad.material.dispose();
  }
  quad.geometry.dispose();
  return { grain: grain.texture, bump: bump.texture, dispose() { grain.dispose(); bump.dispose(); } };
}

export const stoneUniforms = () => ({
  stone: { value: null }, stoneN: { value: null }, uEye: { value: new THREE.Vector3() },
  ...Object.fromEntries(['El', 'Er', 'Eq'].map((k) => [k, { value: Array.from({ length: NE }, () => new THREE.Vector4()) }])),
});

// Le tinte sono scritte come appaiono all'asciutto e in piena luce; qui diventano quelle profonde della pietra vera.
export const stoneColor = (hex, out = new THREE.Color()) => out.set(hex).convertSRGBToLinear();

// look = [scala della trama, grana (oltre 1,5: vena di quarzo), numero della pietra, 1 = bagnata vicino all'acqua]
export function stoneMaterial(uniforms, { instanced = false, paint = null, color = '#6f6a63', look = [0.85, 0.7, 0, 1] } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { ...uniforms, col: { value: stoneColor(color) }, k: { value: new THREE.Vector4(...look) }, ...(paint && { paint: { value: paint } }) }, defines: paint ? { PAINT: 1 } : {},
    vertexShader: `uniform float mir; uniform vec3 col; uniform vec4 k; varying vec3 w,N,L,C; varying vec4 K; ${instanced ? 'attribute vec3 ic; attribute vec4 ik;' : ''}
      void main(){ mat4 M=modelMatrix; C=col; K=k; ${instanced ? 'M=M*instanceMatrix; C=ic; K=ik;' : ''} vec4 p=M*vec4(position,1.); w=p.xyz; mat3 m=mat3(M); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); N=normalize(m*(normal/s)); L=m*position; if(mir<0.) p.y=max(p.y,-.02); p.y*=mir; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 w,N,L,C; varying vec4 K; uniform sampler2D stone,stoneN; uniform vec3 uEye; uniform vec4 El[${NE}]; uniform vec4 Er[${NE}]; uniform vec4 Eq[${NE}];
#ifdef PAINT
 uniform vec3 paint;
#endif
 ${LIGHT_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${SKY_GLSL} ${LAMP_GLSL} ${STONE_GLSL}`,
  });
}

// Sfera a maglia fine con i vertici uniti: si calcola una volta per livello di dettaglio.
const spheres = new Map();
const sphere = (detail) => {
  if (!spheres.has(detail)) { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); spheres.set(detail, mergeVertices(g, 1e-4)); }
  return spheres.get(detail).clone();
};

// Un sasso levigato dall'acqua: ovale, con gobbe larghe e basse.
export function rock(seed, flat = 0.75, amp = 0.07, detail = 26) {
  const g = sphere(detail), P = g.attributes.position, o = seed * 11.7, e1 = Math.sin(o) * 0.13, e2 = Math.cos(o * 1.7) * 0.1, e3 = Math.sin(o * 2.3) * 0.16, e = 2 + flat;
  const lumps = (x, y, z) => Math.sin(x * 1.7 + o) * Math.sin(y * 1.9 + o * 1.3) * Math.sin(z * 1.5 + o * 0.7) + 0.45 * Math.sin(x * 3.3 + z * 2.1 + o) * Math.sin(y * 2.7 - z * 1.9 + o * 2.1) + 0.12 * Math.sin(x * 7.1 + y * 5.3 + o) * Math.sin(z * 6.7 - x * 4.1 + o);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = (Math.abs(x) ** e + Math.abs(y) ** e + Math.abs(z) ** e) ** (-1 / e) * (1 + amp * lumps(x, y, z)), X = x * r, Y = y * r, Z = z * r;
    P.setXYZ(i, X * (1 + e2 * Z), Y * (1 + e1 * X + e2 * Z) + e3 * (0.35 - X * X) * 0.5, Z * (1 + e1 * X));
  }
  g.computeVertexNormals();
  return g;
}

// Il punto più alto (o più basso) della pietra vicino al suo asse: lì si appoggia la successiva.
const rim = (o, up) => {
  o.updateMatrixWorld(); const q = o.geometry.attributes.position, c = new THREE.Vector3(); let m = up ? -9 : 9;
  for (let i = 0; i < q.count; i++) { c.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); if (Math.hypot(c.x - o.position.x, c.z - o.position.z) < 0.16) m = up ? Math.max(m, c.y) : Math.min(m, c.y); }
  return m;
};

// defs: [{ detail?, x, z, y, size: [x, y, z], turn, tilt, color, grain, flat, on }]; on: appoggiata sulla precedente.
// È un passo alla volta (generatore), così costruirle non blocca la pagina.
export function* createStones({ defs, uniforms }) {
  const stones = [];
  for (const [i, d] of defs.entries()) {
    const o = new THREE.Mesh(rock(i * 1.37 + 1.3, d.flat, 0.075, d.detail ?? (d.size[0] > 0.45 || d.on ? 26 : 14)), stoneMaterial(uniforms, { color: d.color, look: [d.size[0] > 0.7 ? 0.55 : 0.85, d.grain, i, 1] }));
    o.frustumCulled = false; o.scale.set(...d.size); o.position.set(d.x, d.y ?? 0, d.z); o.rotation.set(d.tilt * 0.6, d.turn, d.tilt);
    if (d.on) { const under = rim(stones[i - 1], true); o.position.y += under - 0.014 - rim(o, false); }
    o.updateMatrixWorld();
    if (i < NE) { const q = o.quaternion.clone().invert(); uniforms.El.value[i].set(...o.position.toArray(), i); uniforms.Er.value[i].set(...d.size, 0); uniforms.Eq.value[i].set(q.x, q.y, q.z, q.w); }
    stones.push(o); yield o;
  }
}

// Fondale che sale fino alla riva.
export const shore = (z, x) => -0.95 + 1.02 * smoothstep(z + 0.1 * Math.sin(x * 2.1) + 0.28 * Math.max(0, x - 0.2), -1.2, 2.55);
