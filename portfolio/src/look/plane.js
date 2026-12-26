import * as THREE from 'three';
import { FILM_GLSL, LAMP_GLSL, LIFT_GLSL, LIGHT_GLSL, NOISE_GLSL, finishGLSL } from './film';
import { PLANE_SIZE, floatAt, scaleAt } from './flight';

const PAPER = new THREE.Color('#F4EFE2'), { clamp, lerp } = THREE.MathUtils;
const TAIL = new THREE.Vector3(0, -0.12, -1.02);   // dove si annoda il filo, nello spazio dell'aereo

// Quattro pieghe: chiglia, ali interne, ali. "c" vale 0 sulla piega.
function fold() {
  const pos = [], uv = [], crease = [], nose = [0, 0, 1.55], T = -1.05;
  const face = (pts, c) => { pts.forEach((p) => { pos.push(...p); uv.push(p[0] + p[1], p[2] * 0.5); }); crease.push(...c); };
  for (const s of [-1, 1]) {
    face([nose, [s * 0.06, 0.03, T], [0, -0.42, T + 0.1]], [0, 0, 0.4]);
    face([nose, [s * 0.06, 0.03, T], [s * 0.5, 0.15, T]], [0, 0, 0.4]);
    face([nose, [s * 0.5, 0.15, T], [s * 0.98, 0.13, T + 0.06]], [0, 0, 0.5]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('c', new THREE.Float32BufferAttribute(crease, 1));
  g.computeVertexNormals();
  return g;
}

// mark: trasparenza scritta nell'immagine; il bosco la usa per riconoscere ciò che si muove
export function createPlane({ route, near, airGLSL, uniforms, size = PLANE_SIZE, material = {}, mark = '1.' }) {
  const geometry = fold(), object = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: { ...uniforms, paper: { value: PAPER } }, ...material,
    vertexShader: 'uniform float mir; varying vec3 nn,w; varying vec2 v; varying float cr,z; attribute float c; void main(){ v=uv; cr=c; nn=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p.y*=mir; p=viewMatrix*p; z=-p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec3 nn,w; varying vec2 v; varying float cr,z; uniform vec3 paper; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${LIFT_GLSL} ${LAMP_GLSL} ${finishGLSL(airGLSL)}
      void main(){ if(mir<0.&&w.y<0.) discard; vec3 N=normalize(nn), V=normalize(cameraPosition-w); if(dot(N,V)<0.) N=-N;
        float fibre=(n(v*vec2(38.,210.))-.5)*.10+(n(v*vec2(260.,60.))-.5)*.06; vec3 p=paper*(1.+fibre*smoothstep(14.,4.,z));
        float f=max(dot(N,uSunDir),0.), b=max(dot(-N,uSunDir),0.);
        vec3 amb=.34*mix(mix(uShade,uHaze,.45),mix(uHaze,vec3(dot(uHaze,vec3(.333))),.45)*1.25,.5+.5*N.y)+.05; amb=lift(amb,.10+.055*N.y);
        // la carta è sottile: il sole la attraversa anche da dietro (.30)
        vec3 c=p*(amb+uSun*(.30+f*2.0+b*.8)+lamp(w,N,.5))*1.9; c*=mix(.50,1.,smoothstep(0.,.10,cr)); gl_FragColor=vec4(finish(c,w,z),${mark}); }`,
  }));
  object.frustumCulled = false;

  const pose = new THREE.Object3D(), head3 = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3(), was = new THREE.Vector3(), tail = new THREE.Vector3();
  let first = true;
  return {
    object,
    tail: () => tail.copy(TAIL).multiplyScalar(object.scale.x).applyQuaternion(object.quaternion).add(object.position),
    update({ head, camera, time, dt, reduced, rest = 0 }) {
      const calm = reduced ? 0 : 1;
      floatAt(route, head, { head, time, reduced, rest }, head3);
      // la direzione si legge sempre sul percorso, anche quando è finito
      const ahead = Math.min(head > 1 ? route.end ?? 1 : 1, head + 0.008); route.at(ahead, a); route.at(ahead - 0.012, b); dir.subVectors(a, b).normalize();
      const back = Math.max(0.012, head - 0.02); route.at(back, a); route.at(back - 0.012, b); was.subVectors(a, b).normalize();
      const turn = clamp((was.x * dir.z - was.z * dir.x) * 2.6, -0.7, 0.7) * (1 - rest);
      pose.position.copy(head3);
      pose.lookAt(head3.x + dir.x, head3.y + lerp(dir.y * 0.6 + 0.1, 0.03, rest), head3.z + dir.z);
      pose.rotateZ(turn + Math.sin(time * 0.9) * lerp(0.06, 0.025, rest) * calm);
      if (reduced || first) object.quaternion.copy(pose.quaternion); else object.quaternion.slerp(pose.quaternion, 1 - Math.exp(-dt * 5));
      first = false;
      object.scale.setScalar(size * scaleAt(head3.distanceTo(camera.position), near));
      object.position.copy(TAIL).multiplyScalar(-object.scale.x).applyQuaternion(object.quaternion).add(head3);
    },
    dispose() { geometry.dispose(); object.material.dispose(); },
  };
}
