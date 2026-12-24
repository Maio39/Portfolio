// Cielo e pali segnaposto delle pagine di prova. Non entrano nel sito.
import * as THREE from 'three';
import { FILM_GLSL, LIGHT_GLSL, NOISE_GLSL } from '../src/look/film';

export const AIR = 'vec3 air(vec3 c,vec3 w,float z){ return mix(c,tone(mix(uHaze,uVeil,.4)*1.6*uExposure),smoothstep(5.,26.,z)*.72); }';

export function createSky(light) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: light, vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }',
  fragmentShader: `${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} void main(){ vec2 u=gl_FragCoord.xy/res, s=(u-vec2(.62,.52+uSunDir.y*.42))*vec2(res.x/res.y,1.); float y=smoothstep(.30,.98,u.y); vec3 c=mix(mix(uHaze,uVeil,.4)*1.6,uShade*1.2+uHaze*.55,y); c+=uSun*(exp(-dot(s,s)*9.)*.9+smoothstep(.034,.030,length(s))*3.); c=mix(c,uShade*.8+uHaze*.55,smoothstep(.46,.0,u.y)*.8); gl_FragColor=vec4(film(tone(c*uExposure),u,t),1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = -1;
  return sky;
}

export const createMatte = (light) => new THREE.ShaderMaterial({ uniforms: light, vertexShader: 'varying vec3 w,nn; varying float z; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; nn=normal; p=viewMatrix*p; z=-p.z; gl_Position=projectionMatrix*p; }',
  fragmentShader: `varying vec3 w,nn; varying float z; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${AIR} void main(){ vec3 c=.16*(uShade+uHaze*.6+uSun*pow(max(.5+.5*dot(nn,uSunDir),0.),3.)); gl_FragColor=vec4(film(air(tone(c*uExposure),w,z),gl_FragCoord.xy/res,t),1.); }` });
