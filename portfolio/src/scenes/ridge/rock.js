// Roccia della cresta: stessa trama minerale delle pietre del lago, ma spezzata invece che levigata.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DONE_GLSL, FAST_NOISE_GLSL, FILM_GLSL, LIGHT_GLSL } from '../../look/film';
import { dice, noise } from '../forest/place';
import { AIR_GLSL } from './air';
import { MIST_GLSL } from './mist';
import { crest, ground } from './place';

const { clamp, smoothstep: ss } = THREE.MathUtils;

// Un masso: solido tagliato da piani a caso, con gli spigoli appena consumati.
export function boulder(seed, detail, { cuts = 13, flat = 1, wear = 17 } = {}) {
  const base = new THREE.IcosahedronGeometry(1, detail); base.deleteAttribute('uv'); base.deleteAttribute('normal');
  const g = mergeVertices(base, 1e-4), P = g.attributes.position, { rnd, rr } = dice(seed * 977 + 13), planes = [], v = new THREE.Vector3();
  for (let i = 0; i < cuts; i++) planes.push([new THREE.Vector3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), rr(0.52, 0.9)]);
  planes.push([new THREE.Vector3(rr(-0.15, 0.15), 1, rr(-0.15, 0.15)).normalize(), 0.5 * flat], [new THREE.Vector3(0, -1, 0), 0.55]);
  const o = rnd() * 50;
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize(); let s = 0; planes.forEach(([n, d]) => { const q = v.dot(n) / d; if (q > 0) s += q ** wear; });
    const chip = (noise(v.x * 3.3 + v.z * 1.7 + o, v.y * 3.3 + v.z * 2.1) - 0.5) * 0.11 + (noise(v.x * 9 + v.z * 4 + o, v.y * 9 - v.z * 5) - 0.5) * 0.045;
    v.multiplyScalar(Math.min(1.5, s ** (-1 / wear)) * (1 + chip)); P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// Il terreno: maglia fitta sul crinale, larga lontano. m = (luce che arriva negli incavi, erba, sentiero).
export async function terrain({ small, pause }) {
  const W = small ? 130 : 210, L = small ? 280 : 470, D0 = -7, D1 = 92, n = (W + 1) * (L + 1), pos = new Float32Array(n * 3), m = new Float32Array(n * 3), N = new Float32Array(n * 3), H = new Float32Array(n), index = new Uint32Array(W * L * 6);
  const along = (j) => { const v = j / L; return D0 + (D1 - D0) * (0.32 * v + 0.68 * v * v); }, across = (i) => { const u = (i / W) * 2 - 1; return 46 * (0.13 * u + 0.87 * u ** 3); };
  for (let j = 0; j <= L; j++) {
    const d = along(j), c = crest(clamp(d, -10, 80));
    for (let i = 0; i <= W; i++) { const k = j * (W + 1) + i, x = c + across(i); H[k] = ground(x, d); pos[k * 3] = x; pos[k * 3 + 1] = H[k]; pos[k * 3 + 2] = -d; }
    if (j % 6 === 0) await pause();
  }
  for (let j = 0, q = 0; j < L; j++) for (let i = 0; i < W; i++) { const k = j * (W + 1) + i; index.set([k, k + 1, k + W + 1, k + 1, k + W + 2, k + W + 1], q); q += 6; }
  const at = (i, j) => clamp(j, 0, L) * (W + 1) + clamp(i, 0, W);
  for (let j = 0; j <= L; j++) {
    const d = along(j);
    for (let i = 0; i <= W; i++) {
      const k = at(i, j), x = pos[k * 3], h = H[k]; let shut = 0;
      // quanto cielo è coperto da ciò che sta attorno, a tre distanze
      for (const r of [2, 5, 11]) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = at(i + a * r, j + b * r), far = Math.hypot(pos[q * 3] - x, pos[q * 3 + 2] + d) + 1e-3; shut += Math.max(0, (H[q] - h) / Math.hypot(far, H[q] - h)); }
      const l = at(i - 1, j), e = at(i + 1, j), f = at(i, j + 1), g = at(i, j - 1), sx = (H[e] - H[l]) / (pos[e * 3] - pos[l * 3] || 1), sz = (H[f] - H[g] - sx * (pos[f * 3] - pos[g * 3])) / (pos[g * 3 + 2] - pos[f * 3 + 2] || 1), far = Math.hypot(sx, 1, sz), slope = Math.hypot(sx, sz), o = Math.abs(x - crest(d));
      N[k * 3] = -sx / far; N[k * 3 + 1] = 1 / far; N[k * 3 + 2] = sz / far; m[k * 3] = 1 - clamp(shut / 7, 0, 0.85);
      m[k * 3 + 1] = green(x, d) * (1 - ss(slope, 0.45, 0.85)); m[k * 3 + 2] = 1 - ss(o + (noise(x * 1.6, d * 1.6) - 0.5) * 0.45, 0.32, 0.72);
      m[k * 3 + 2] *= 1 - 0.85 * ss(d, 34, 50);
    }
    if (j % 24 === 0) await pause();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('m0', new THREE.BufferAttribute(m, 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}
// dove cresce l'erba: ai lati del sentiero, a chiazze
export const green = (x, d) => { const o = Math.abs(x - crest(d)); return ss(noise(x * 0.42 + 3, d * 0.42) * 0.65 + noise(x * 1.1, d * 1.1 + 8) * 0.35, 0.36, 0.6) * ss(o, 0.45, 0.9) * (1 - ss(o, 3, 7)) * (1 - 0.8 * ss(d, 34, 58)); };

// ---- ombre del sole: disegnate una volta sola in un'immagine di distanze
export const SHADE_GLSL = `uniform sampler2DShadow sunMap; uniform mat4 sunMat; uniform vec4 flyer; uniform float sunStep;
 float sunlit(vec3 w,vec3 g){ vec4 q=sunMat*vec4(w+g*.035,1.); if(any(greaterThan(abs(q.xyz-.5),vec3(.499)))) return 1.; float s=0.; for(int i=0;i<4;i++) s+=texture(sunMap,vec3(q.xy+(vec2(float(i&1),float(i>>1))*2.-1.)*sunStep*.9,q.z-.0006)); s*=.25;
  vec3 a=w+uSunDir*((flyer.y-w.y)/uSunDir.y)-flyer.xyz; return s*(1.-.6*smoothstep(flyer.w*1.25,flyer.w*.35,length(a.xz))*step(w.y,flyer.y)); }`;

export function createSunMap(uniforms, sun, size) {
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true }); target.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
  Object.assign(target.depthTexture, { compareFunction: THREE.LessEqualCompare, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const eye = new THREE.OrthographicCamera(-15, 15, 34, -34, 1, 130), scene = new THREE.Scene(), stuff = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p;\n#endif\n gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
  const mid = new THREE.Vector3(0.5, 8, -28); eye.up.set(0, 0, -1); eye.position.copy(sun).multiplyScalar(60).add(mid); eye.lookAt(mid); eye.updateMatrixWorld();
  uniforms.sunMap = { value: target.depthTexture }; uniforms.sunStep = { value: 1 / size };
  uniforms.sunMat = { value: new THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5).scale(new THREE.Vector3(0.5, 0.5, 0.5)).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse) };
  return {
    add(o) { o.updateMatrixWorld(); const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, stuff, o.count) : new THREE.Mesh(o.geometry, stuff); if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix; c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.frustumCulled = false; scene.add(c); },
    ready(r) { const was = r.getRenderTarget(); r.setRenderTarget(target); const done = r.compileAsync(scene, eye); r.setRenderTarget(was); return done; },
    // poche forme per volta, così la pagina resta fluida; vero quando ha finito
    draw(r, step, many = 8) {
      const was = r.getRenderTarget(), auto = r.autoClear, list = scene.children; list.forEach((o, i) => { o.visible = Math.floor(i / many) === step; });
      r.setRenderTarget(target); r.autoClear = false; if (!step) r.clear(); r.render(scene, eye); r.autoClear = auto; r.setRenderTarget(was);
      if ((step + 1) * many < list.length) return false; scene.clear(); return true;
    },
    dispose() { target.depthTexture.dispose(); target.dispose(); stuff.dispose(); },
  };
}

// ---- materiale
const CLIFF = (near) => `varying vec3 w,N,L,m; varying vec4 k; uniform sampler2D stone; uniform vec3 uEye; uniform float thin; uniform vec4 piles[4]; ${LIGHT_GLSL} ${FAST_NOISE_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${AIR_GLSL} ${SHADE_GLSL} ${MIST_GLSL}
 float two(vec2 p){ return n(p)*.64+n(p*2.3+5.1)*.36; }
 // trama e rilievo in una lettura sola: rilievo (xy), grana (z), macchie (w); da ogni lato che conta in quel punto
 vec2 lay(vec3 p,vec3 b,vec3 dx,vec3 dy,float k,inout vec3 o){ vec2 a=vec2(0.); if(b.x>0.){ vec4 q=textureGrad(stone,p.zy,dx.zy,dy.zy); a+=q.zw*b.x; q=q*2.-1.; o+=vec3(0.,q.y,q.x)*b.x*k; } if(b.y>0.){ vec4 q=textureGrad(stone,p.xz,dx.xz,dy.xz); a+=q.zw*b.y; q=q*2.-1.; o+=vec3(q.x,0.,q.y)*b.y*k; } if(b.z>0.){ vec4 q=textureGrad(stone,p.xy,dx.xy,dy.xy); a+=q.zw*b.z; q=q*2.-1.; o+=vec3(q.x,q.y,0.)*b.z*k; } return a; }
 void main(){ vec3 g=normalize(N), V=uEye-w; float ds=length(V); V/=ds; vec3 b=pow(abs(g),vec3(7.)); b/=b.x+b.y+b.z; b=max(b-.12,0.); b/=b.x+b.y+b.z;
  float drown=mist(w); if(drown>.995){ gl_FragColor=vec4(done(mistColor(-V,w,ds)),1.); return; }
  vec3 p=L+k.z*7.3, dx=dFdx(p), dy=dFdy(p); vec3 bump=vec3(0.); vec2 A=lay(p*.21,b,dx*.21,dy*.21,.35,bump), B=vec2(.5), F=vec2(.5); float mid=smoothstep(42.,28.,ds); if(mid>0.) B=mix(B,lay(p*.93,b,dx*.93,dy*.93,.85*mid,bump),mid); if(mid<1.) B=mix(lay(p*.061+.3,b,dx*.061,dy*.061,1.25*(1.-mid),bump),B,mid);
  ${near ? 'float close=smoothstep(11.,3.,ds); if(close>0.) F=mix(F,lay(p*3.7,b,dx*3.7,dy*3.7,.75*close,bump),close);' : ''}
  float n0=n(w.xz*.7+w.y*.9), mud=smoothstep(.35,.65,n(w.xz*3.1)), grass=m.y, trod=m.z, big=two(w.xz*.3+w.y*.37), lay=(w.y+.32*w.x-.12*w.z)*1.18+.35*(A.y-.5)+.25*(big-.5);
  vec3 n=normalize(bump*mix(1.,.55,max(grass,trod))+g*1.02);
  // calcare grigio: strati chiari e scuri, macchie di lichene, crepe
  vec3 al=mix(vec3(.070,.066,.061),vec3(.165,.154,.137),smoothstep(.25,.75,A.y*.6+big*.5))*(.74+.52*B.x)*(.92+.16*A.x); float line=n1(lay*3.1)*.6+n1(lay*8.7)*.4; al*=.74+.52*mix(line,.5,.65*smoothstep(12.,45.,ds)); al*=.72+.5*A.y; al*=mix(1.,.55,smoothstep(.10,.02,abs(fract(lay)-.47))*.7);
  float lich=smoothstep(.56,.72,two(w.xz*2.1+w.y*1.9+5.)*.7+.45*B.y-.12)*smoothstep(-.1,.5,g.y); al=mix(al,vec3(.120,.112,.045)*(.6+.8*B.x),lich*.45); al=mix(al,al*.45,smoothstep(.44,.28,B.x)*.15); // fratture: linee sottili e irregolari, a due grandezze
  vec2 u=b.y>.5?p.xz:b.x>.5?p.zy:p.xy; float fine=ds*thin*2., c1=abs(fbm(u*.62+k.z)-.47), c2=ds<26.?abs(two(u*2.9+9.)-.5):1.; float crack=max(smoothstep(.016+fine*.3,.0,c1)*smoothstep(.97,.82,g.y),smoothstep(.022+fine,.0,c2)*.6*smoothstep(26.,8.,ds)); al*=1.-.62*crack*smoothstep(.30,.58,n0)*mix(.55,1.,smoothstep(38.,9.,ds))*smoothstep(.60,.85,max(b.x,max(b.y,b.z)))*(1.-max(grass,trod)); al*=.55+.9*F.x;
  float dirt=smoothstep(.80,.96,g.y)*smoothstep(.40,.62,two(w.xz*.9+2.)*.75+B.y*.25)*(1.-step(.01,k.z)); al=mix(al,mix(vec3(.082,.068,.052),vec3(.150,.134,.112),B.y)*(.45+1.1*F.x)*(.6+.8*B.x),dirt*.85);
  al*=k.x*mix(.55,1.08,smoothstep(.45,.95,m.x));
  vec3 soil=mix(vec3(.050,.038,.025),vec3(.046,.047,.017),mud)*(.6+.8*B.x); al=mix(al,soil,grass);
   vec3 dust=mix(vec3(.112,.092,.068),vec3(.168,.147,.118),B.y*.6+.4*A.y)*(.50+.95*B.x); al=mix(al,dust,trod*.9);
  float ao=m.x*k.y; for(int i=0;i<4;i++){ vec3 q=w-piles[i].xyz; ao*=mix(.42,1.,smoothstep(.22,.72,length(q)*piles[i].w)); }
  float sh=sunlit(w,g); vec3 sc=uSun*2.7; float up=n.y*.5+.5;
  vec3 amb=mix(far(n)*.80,skyUp,up);
  amb=mix(amb,vec3(dot(amb,vec3(.3,.6,.1))),.35); float nl=max(dot(n,uSunDir),0.); vec3 dif=amb*1.75*ao+sc*nl*sh+sc*.10*max(dot(g,normalize(vec3(-uSunDir.x,.1,-uSunDir.z))),0.)*ao;     // luce rimbalzata dalla nebbia e dalla roccia al sole
  float ro=mix(.72,.95,max(grass,trod)); vec3 hv=normalize(V+uSunDir); float al2=ro*ro, nh=max(dot(n,hv),0.), D=al2*al2/pow(nh*nh*(al2*al2-1.)+1.,2.); vec3 sp=sc*sh*nl*min(D*.05*(.04+.96*pow(1.-max(dot(V,hv),0.),5.))*4.,1.);
  vec3 c=al*1.35*dif+sp*.5; c=mix(c,far(-V),(1.-exp(-ds*.0062))*.92); c=mix(c,mistColor(-V,w,ds),drown); gl_FragColor=vec4(done(c),1.); }`;

// la trama delle pietre del lago, con il suo rilievo nella stessa immagine
export async function packStone(renderer, { grain, bump }, size) {
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: grain }, b: { value: bump } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D a,b; void main(){ gl_FragColor=vec4(texture2D(b,u).xy,texture2D(a,u).rb); }' }));
  quad.frustumCulled = false; const scene = new THREE.Scene().add(quad), eye = new THREE.Camera(), was = renderer.getRenderTarget();
  renderer.setRenderTarget(target); const ready = renderer.compileAsync(scene, eye); renderer.setRenderTarget(was); await ready;
  renderer.setRenderTarget(target); renderer.render(scene, eye); renderer.setRenderTarget(was); quad.geometry.dispose(); quad.material.dispose(); return target;
}

export function cliffMaterial(uniforms, { instanced = false, near = true } = {}) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 w,N,L,m; varying vec4 k; ${instanced ? 'attribute vec4 ik; attribute float ig;' : 'attribute vec3 m0;'}
      void main(){ mat4 M=modelMatrix; ${instanced ? 'M=M*instanceMatrix;' : ''} vec4 p=M*vec4(position,1.); w=p.xyz; mat3 q=mat3(M); vec3 s=vec3(dot(q[0],q[0]),dot(q[1],q[1]),dot(q[2],q[2])); N=normalize(q*(normal/s));
        ${instanced ? 'L=q*position; k=ik; m=vec3(mix(.38,1.,smoothstep(-.02,.30*ik.w,w.y-ig)),0.,0.);' : 'L=w; k=vec4(1.,1.,0.,1.); m=m0;'} gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: CLIFF(near),
  });
}
