import * as THREE from 'three';
import { FILM_GLSL, LAMP_GLSL, LIFT_GLSL, LIGHT_GLSL, NOISE_GLSL, finishGLSL } from './film';
import { PLANE_SIZE, THREAD_RATIO, floatAt, minWidth, scaleAt } from './flight';

export const RED = new THREE.Color('#B3120E');

export function createThread({ route, near, airGLSL, uniforms, size = PLANE_SIZE, segments = 420, material = {} }) {
  const count = segments + 1, half = size * THREAD_RATIO, geometry = new THREE.BufferGeometry(), index = [];
  for (let i = 0; i < segments; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
  geometry.setAttribute('e', new THREE.BufferAttribute(new Float32Array(count * 4), 2));
  geometry.setIndex(index);

  const object = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { ...uniforms, base: { value: RED }, twist: { value: 0.5 / half } }, ...material,
    vertexShader: 'uniform float mir; attribute vec2 e; varying vec2 k; varying vec3 w; varying float z; void main(){ k=e; w=position; vec4 q=vec4(position,1.); q.y*=mir; q=viewMatrix*q; z=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec2 k; varying vec3 w; varying float z; uniform vec3 base; uniform float twist; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${LIFT_GLSL} ${LAMP_GLSL} ${finishGLSL(airGLSL)}
      void main(){ float x=(k.y-.5)*2., nx=clamp(x,-.98,.98), nz=sqrt(1.-nx*nx), a=smoothstep(1.,.70,abs(x)); if(mir<0.) a*=1.-smoothstep(5.,9.,z); if(a<.06) discard;
        float s=abs(fract(k.x*twist+asin(nx)*.62)-.5)*2., fine=fwidth(k.x*twist), ply=mix(mix(.55,1.1,smoothstep(0.,.6,s)),.88,smoothstep(.2,.7,fine));
        vec3 amb=lift(mix(uShade,uHaze,.65)*1.5+.10,.95); vec3 c=base*(amb*(.55+.6*nz)+uSun*(.55*nz+.9*x*x)+lamp(w,vec3(0.),1.)*2.)*.5*ply; gl_FragColor=vec4(finish(c,w,z),a); }`,
  }));
  object.frustumCulled = false;

  const p = new THREE.Vector3(), next = new THREE.Vector3(), eye = new THREE.Vector3(), side = new THREE.Vector3(), before = new THREE.Vector3();
  return {
    object,
    update({ head, camera, time, reduced, rest, height }) {
      const pos = geometry.attributes.position, e = geometry.attributes.e, f = { head, time, reduced, rest }, end = Math.max(head, 1e-3);
      for (let i = 0; i < count; i++) {
        const q = (i / segments) * end;
        floatAt(route, q, f, p);
        // direzione: un passo avanti, o indietro alla fine del percorso
        if (q < 0.998) floatAt(route, q + 0.0015, f, next).sub(p); else floatAt(route, q - 0.0015, f, next).sub(p).negate();
        const d = p.distanceTo(camera.position);
        side.crossVectors(next, eye.subVectors(p, camera.position)).normalize();
        if (i && side.dot(before) < 0) side.negate();          // niente torsioni a farfalla quando il filo punta verso di noi
        before.copy(side); side.multiplyScalar(Math.max(half * scaleAt(d, near), minWidth(d, camera.fov, height)));
        pos.setXYZ(i * 2, p.x - side.x, p.y - side.y, p.z - side.z); pos.setXYZ(i * 2 + 1, p.x + side.x, p.y + side.y, p.z + side.z);
        const run = q * route.length; e.setXY(i * 2, run, 0); e.setXY(i * 2 + 1, run, 1);
      }
      pos.needsUpdate = e.needsUpdate = true;
    },
    dispose() { geometry.dispose(); object.material.dispose(); },
  };
}
