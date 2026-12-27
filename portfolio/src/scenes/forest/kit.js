// Attrezzi del bosco: immagini, modelli compressi e il materiale comune a tutto ciò che cresce, cammina o vola.
import * as THREE from 'three';
import { FAST_NOISE_GLSL, TONE_GLSL } from '../../look/film';
import { photo, pixels } from '../../look/pixels';
import { sampler } from './ground';
import { WIND, WIND_GLSL } from './life';
import { SUN, hash } from './place';


// ---- file
const file = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
export function texture(url, { srgb, repeat = true, small }) {
  const t = photo(url, { cut: !repeat });
  Object.assign(t, { colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, anisotropy: small ? 4 : 16 });
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// altezze di un'immagine in bianco e nero, da leggere punto per punto
export const relief = async (url) => {
  return sampler(await pixels(url, { mono: true }));
};
export const unzip = async (url) => new Response((await file(url)).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

// ---- modelli
const half = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024)); };
export const geo = (P, N, U, I, C) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
  if (N) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3));
  if (U) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2));
  if (C) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
  if (I) g.setIndex(I instanceof Uint16Array || I instanceof Uint32Array ? new THREE.BufferAttribute(I, 1) : I);
  return g;
};
const linear = (c) => ((c / 255) ** 2.2);
export function createModels(META, buf) {
  const lods = (name) => {
    const { lo, s, lods: L } = META[name],
      G = L.map(([v, i, p, n, u, x]) => geo(Array.from(new Uint16Array(buf, p, v * 3), (q, k) => lo[k % 3] + (q / 65535) * s), Array.from(new Int8Array(buf, n, v * 3), (q) => q / 127), Array.from(new Uint16Array(buf, u, v * 2), half), new Uint16Array(buf, x, i)));
    return G.length > 1 ? G : [G[0], G[0]];
  };
  // aghi: un triangolo l'uno. Da lontano se ne tengono meno, ma più larghi: la chioma pesa meno e resta piena
  const needles = (name, share, fat) => {
    const { lo, s, n, w, a, b, nn, c } = META[name],
      A = new Uint16Array(buf, a, n * 3),
      B = new Uint16Array(buf, b, n * 3),
      D = new Int8Array(buf, nn, n * 3),
      C = new Uint8Array(buf, c, n * 3),
      m = Math.min(n, Math.floor((META[name].full ?? n) * share)),
      P = [],
      N = [],
      K = [],
      u = new THREE.Vector3(),
      v = new THREE.Vector3(),
      z = new THREE.Vector3(),
      e = new THREE.Vector3();
    for (let i = 0; i < m; i++) {
      const j = i * 3;
      u.set(A[j], A[j + 1], A[j + 2]).multiplyScalar(s / 65535);
      v.set(B[j], B[j + 1], B[j + 2]).multiplyScalar(s / 65535);
      z.set(D[j], D[j + 1], D[j + 2]).normalize();
      e.subVectors(v, u);
      v.addScaledVector(e, (fat - 1) * 0.12);
      e.cross(z).normalize().multiplyScalar(w * fat);
      for (const [q, g] of [[u, -1], [u, 1], [v, 0]]) {
        P.push(lo[0] + q.x + e.x * g, lo[1] + q.y + e.y * g, lo[2] + q.z + e.z * g);
        N.push(z.x, z.y, z.z);
        K.push(linear(C[j]), linear(C[j + 1]), linear(C[j + 2]));
      }
    }
    return geo(P, N, null, null, K);
  };
  return { lods, needles };
}

// ---- materiale
// rumore pronto in un'immagine: costa meno che calcolarlo a ogni punto
export const noiseTexture = () => {
  const d = new Uint8Array(65536);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) d[j * 256 + i] = hash(i < 128 ? i : i - 256, j < 128 ? j : j - 256) * 255;
  const t = new THREE.DataTexture(d, 256, 256, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};
export const SHARP = '-0.8', SHARP_MAP = THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, ${SHARP} )`);
// ombre sfumate con nove letture; solo per i materiali del bosco, le altre scene non cambiano
const SOFT = THREE.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', `#if defined( SHADOWMAP_TYPE_PCF_SOFT )
  { vec2 q=shadowCoord.xy*shadowMapSize-.5, i0=floor(q), f=q-i0; vec2 a=.5*(1.-f)*(1.-f), c=.5*f*f, b=1.-a-c; shadow=0.; for(int j=0;j<3;j++) for(int i=0;i<3;i++){ float w=(i==0?a.x:i==1?b.x:c.x)*(j==0?a.y:j==1?b.y:c.y); shadow+=w*texture2DCompare(shadowMap,(i0+vec2(float(i),float(j))-.5+.5)/shadowMapSize,shadowCoord.z); } }
  #elif defined( SHADOWMAP_TYPE_PCF )`);
export const NRM = (k) => `{ vec3 q=texture2D(normalMap,vNormalMapUv,${SHARP}).xyz; occl=q.z; q.xy=(q.xy*2.-1.)*${k.toFixed(2)}; q.z=sqrt(max(.05,1.-dot(q.xy,q.xy))); normal=normalize(tbn*q); }`;
const THIN = (k) => `#include <lights_fragment_begin>
  { float back=saturate(-dot(geometryNormal,directLight.direction)*.75+.35), look=pow(saturate(dot(geometryViewDir,-directLight.direction)),4.); reflectedLight.directDiffuse+=pow(diffuseColor.rgb,vec3(.85))*vec3(1.,.90,.40)*directLight.color*back*(${k.toFixed(2)}*(.18+look)); }`;
const WP = 'gp=(modelMatrix*\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\nvec4(transformed,1.)).xyz;';
// materiale fisico con i pezzi che servono qui. head/map/normal/after: codice in più nei punti previsti
export const createMat = ({ fog, flyer, ntex }) => (o, { head = '', map = '', normal = '', after = '', thin = 0, uni = {}, rough = '', low = 0, flex = '', live = 0, vertex = '', vhead = '', rim = 0 } = {}) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, ...o });
  const key = JSON.stringify([head, map, normal, after, thin, rough, low, flex, live, vertex, vhead, rim]);
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uni, { ntex, ...fog.uniforms, ...(flex ? WIND : {}), flyer, sunward: { value: SUN } });
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 gp; varying float vlow; ${flex ? WIND_GLSL : ''} ${vhead}`).replace('#include <begin_vertex>', `#include <begin_vertex>
${flex ? `{ mat3 im=mat3(instanceMatrix); vec3 w0=(instanceMatrix*vec4(transformed,1.)).xyz, mv=wind(w0,${flex}); transformed+=(mv*im)/dot(im[0],im[0]); vwind=length(mv)/(distance(w0,cameraPosition)+.3); }` : ''}\nvlow=${low ? `mix(.30,1.,smoothstep(0.,${low.toFixed(2)},position.y))` : '1.'};\n${WP}`);
  if (vertex) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvec3 objn=objectNormal; vec3 transformed=vec3(position); ${vertex} objectNormal=objn;`).replace('#include <begin_vertex>', '');
  let f = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 gp; uniform vec4 flyer; varying float vlow; ${flex ? 'varying float vwind;' : ''} uniform vec3 sunward; float occl=1.; ${FAST_NOISE_GLSL} ${TONE_GLSL} ${fog.glsl} ${head}`).replace('#include <tonemapping_fragment>', '{ vec4 m=haze(gl_FragCoord.xy,length(vViewPosition)); gl_FragColor.rgb=grade(gl_FragColor.rgb*m.a+m.rgb); ' + (live ? `gl_FragColor.a=${typeof live === 'string' ? live : live.toFixed(2)};` : flex ? 'gl_FragColor.a=1.-.15*smoothstep(.0002,.0012,vwind)-.15*smoothstep(.003,.015,vwind);' : 'gl_FragColor.a=1.;') + ' }');
  if (o.alphaTest) f = f.replace('#include <alphatest_fragment>', 'diffuseColor.a*=smoothstep(.05,.24,abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)))); // le foglie viste di taglio svaniscono, non si spezzano\n#include <alphatest_fragment>');
  if (map) f = f.replace('#include <map_fragment>', map);
    if (rough) f = f.replace('#include <roughnessmap_fragment>', rough).replace('#include <color_fragment>', '');
    if (normal) f = f.replace('#include <normal_fragment_maps>', normal);
    if (thin) f = f.replace('#include <lights_fragment_begin>', THIN(thin));
    if (rim) f = f.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n{ float e=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),2.2), l=pow(saturate(dot(geometryViewDir,-directLight.direction)*.5+.5),3.); reflectedLight.directDiffuse+=(diffuseColor.rgb*1.5+.05)*vec3(1.,.8,.5)*directLight.color*e*l*${rim.toFixed(2)}; }`);
  sh.fragmentShader = f.replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=occl*vlow; reflectedLight.indirectSpecular*=0.; reflectedLight.directSpecular*=0.120; ${after}`)
    .replaceAll('#include <map_fragment>', SHARP_MAP).replace('#include <shadowmap_pars_fragment>', SOFT);
  }; return m;
};
