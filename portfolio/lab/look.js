// Pagina di prova, solo in locale: non entra nel sito pubblicato.
// Lo stesso filo e lo stesso aereo nella luce di ogni tappa, con sfondo neutro.
import '@fontsource-variable/hanken-grotesk/wght.css';
import * as THREE from 'three';
import it from '../src/locales/it/translation.json';
import { STAGES } from '../src/content/stages';
import { createLight, dayAt, setLight } from '../src/look/day';
import { FILM_GLSL, LIGHT_GLSL, NOISE_GLSL } from '../src/look/film';
import { createRoute } from '../src/look/flight';
import { createPlane } from '../src/look/plane';
import { createThread } from '../src/look/thread';

const W = 720, H = 450, renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, W / H, 0.1, 80);
camera.position.set(0, 1.1, 4); camera.lookAt(0, 0.85, -4); camera.updateMatrixWorld();
const light = createLight(); light.res.value.set(W, H);
const AIR = 'vec3 air(vec3 c,vec3 w,float z){ return mix(c,tone(mix(uHaze,uVeil,.4)*1.6*uExposure),smoothstep(5.,26.,z)*.72); }';

const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: light, vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }',
  fragmentShader: `${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} void main(){ vec2 u=gl_FragCoord.xy/res, s=(u-vec2(.62,.52+uSunDir.y*.42))*vec2(res.x/res.y,1.); float y=smoothstep(.30,.98,u.y); vec3 c=mix(mix(uHaze,uVeil,.4)*1.6,uShade*1.2+uHaze*.55,y); c+=uSun*(exp(-dot(s,s)*9.)*.9+smoothstep(.034,.030,length(s))*3.); c=mix(c,uShade*.8+uHaze*.55,smoothstep(.46,.0,u.y)*.8); gl_FragColor=vec4(film(tone(c*uExposure),u,t),1.); }` }));
sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
// quattro pali: servono solo a vedere filo e aereo passare dietro
const post = new THREE.ShaderMaterial({ uniforms: light, vertexShader: 'varying vec3 w,nn; varying float z; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; nn=normal; p=viewMatrix*p; z=-p.z; gl_Position=projectionMatrix*p; }',
  fragmentShader: `varying vec3 w,nn; varying float z; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${AIR} void main(){ vec3 c=.16*(uShade+uHaze*.6+uSun*pow(max(.5+.5*dot(nn,uSunDir),0.),3.)); gl_FragColor=vec4(film(air(tone(c*uExposure),w,z),gl_FragCoord.xy/res,t),1.); }` });
[[-0.95, 0.1, 0.06], [1.12, -3.0, 0.1], [-2.0, -6.9, 0.16], [2.3, -10.8, 0.22]].forEach(([x, z, r]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, 16, 24), post); m.position.set(x, 2, z); scene.add(m); });

const route = createRoute([[1.5, 0.35, 2.6], [0.7, 0.62, 1.6], [-0.4, 0.85, 0.4], [-1.25, 0.95, -0.4], [-0.9, 1.0, -1.9], [0.5, 0.92, -2.7], [1.6, 0.98, -3.2], [1.0, 1.2, -5.2], [-1.4, 1.2, -6.4], [-2.4, 1.3, -8.2], [0, 1.45, -10.2], [2.6, 1.6, -11.5], [2.0, 1.9, -15]]);
const look = { route, near: 4, airGLSL: AIR, uniforms: light }, thread = createThread(look), plane = createPlane(look);
scene.add(thread.object, plane.object);

const panels = STAGES.map((stage) => {
  const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption');
  c.width = W; c.height = H; t.textContent = it.stages[stage.id].name; f.append(c, t); document.getElementById('grid').append(f);
  return { ctx: c.getContext('2d'), day: dayAt(stage.id, 0.5), };
});
const input = document.getElementById('head'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let head = +input.value, last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - last) / 1000, 0.1); last = now; head += (input.value - head) * (1 - Math.exp(-dt * 6));
  const time = reduced ? 0 : now / 1000, f = { head, time, dt, reduced, camera, height: H };
  light.t.value = time; thread.update(f); plane.update(f);
  panels.forEach(({ ctx, day }) => { setLight(light, day); const e = THREE.MathUtils.degToRad(day.sunElevation); light.uSunDir.value.set(0.25, Math.sin(Math.abs(e)) + 0.08, -Math.cos(e)).normalize(); renderer.render(scene, camera); ctx.drawImage(renderer.domElement, 0, 0); });
});
