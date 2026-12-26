// Il mare di nebbia sotto la cresta: onde lente e tonde, illuminate dal sole. La roccia vi sparisce dentro.
import * as THREE from 'three';
import { DONE_GLSL, FAST_NOISE_GLSL, FILM_GLSL, LIGHT_GLSL } from '../../look/film';
import { AIR_GLSL, VERTEX_NOISE_GLSL } from './air';
import { SEA } from './place';

// Da usare dopo rumore e aria. swell(xz) = altezza della nebbia; mist(punto) = quanto il punto è immerso.
export const MIST_GLSL = `
 float n1(float x){ return n(vec2(x,.5)); }
 float puff(vec2 p){ return abs(2.*n(p)-1.); }
 float swell(vec2 p){ p*=.085; p.x+=t*.006; float s=.50*n(p*.55+3.)+.34*puff(p+vec2(t*.004,0.))+.19*puff(p*2.3+7.)+.10*puff(p*4.9-vec2(t*.010,0.)); return s*4.6-1.9; }
 float mist(vec3 w){ if(w.y>${(SEA + 4.6).toFixed(2)}) return 0.; float h=w.y-(${SEA.toFixed(2)}+swell(w.xz)); return smoothstep(1.5,-.15,h+(n(w.xz*.9+vec2(t*.05,w.y*.7))-.5)*1.1); }
 vec3 mistColor(vec3 d,vec3 w,float ds){ float e=mix(.35,2.5,smoothstep(8.,60.,ds)), a=swell(w.xz); vec3 g=normalize(vec3(a-swell(w.xz+vec2(e,0.)),e*1.15,a-swell(w.xz+vec2(0.,e)))); float l=.5+.5*dot(g,uSunDir), deep=smoothstep(-1.6,1.3,a);
  vec3 c=mix(far(d)*vec3(.70,.76,.84),uSun*1.02+.06,pow(l,1.6)*mix(.45,1.,deep)); return mix(c,far(d)*1.03,smoothstep(14.,75.,ds)*.93); }`;

export function createSea({ uniforms, small }) {
  const g = new THREE.PlaneGeometry(2, 2, small ? 120 : 220, small ? 90 : 160).rotateX(-Math.PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const u = P.getX(i), v = (1 - P.getZ(i)) / 2; P.setXYZ(i, 170 * (0.3 * u + 0.7 * u ** 3), 0, 14 - 125 * (0.4 * v + 0.6 * v * v)); }
  const object = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 w; ${LIGHT_GLSL} ${VERTEX_NOISE_GLSL} ${AIR_GLSL} ${MIST_GLSL} void main(){ vec4 p=modelMatrix*vec4(position,1.); p.y=${SEA.toFixed(2)}+swell(p.xz); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 w; uniform vec3 uEye; ${LIGHT_GLSL} ${FAST_NOISE_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${AIR_GLSL} ${MIST_GLSL} void main(){ vec3 d=w-uEye; float ds=length(d); gl_FragColor=vec4(done(mistColor(d/ds,w,ds)),1.); }`,
  }));
  object.frustumCulled = false; return { object, dispose() { g.dispose(); object.material.dispose(); } };
}
