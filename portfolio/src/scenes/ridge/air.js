// Luce del cielo sulla cresta: si calcola qui una volta per fotogramma, invece che a ogni punto della roccia.
import * as THREE from 'three';

const { lerp, smoothstep: ss } = THREE.MathUtils;
// lo stesso cielo di look/sky.js, morbido, letto in una direzione
export function skyAt(light, d, out) {
  const s = light.uSunDir.value, y = Math.max(d.y, 0), c = Math.max(d.dot(s), 0), az = 0.5 + (0.5 * (d.x * s.x + d.z * s.z)) / (Math.hypot(d.x, d.z) * Math.hypot(s.x, s.z) + 1e-5), low = ss(y, 0, 0.16), high = ss(y, 0.05, 0.46), glow = light.uGlow.value;
  ['r', 'g', 'b'].forEach((k, i) => {
    const a = lerp(light.uDusk.value[k], glow[k], az ** 3), b = lerp(light.uDuskMid.value[k], light.uGlowMid.value[k], az * az);
    out[k] = lerp(lerp(a, b, low), light.uZenith.value[k], high) + glow[k] * [0.91, 1.05, 1][i] * (c ** 8 * 0.32 + c ** 60 * 0.55);
  });
  return out;
}
export const airUniforms = () => ({ skyUp: { value: new THREE.Color() }, airSun: { value: new THREE.Color() }, airFar: { value: new THREE.Color() } });
const d = new THREE.Vector3(), c = new THREE.Color();
export function setAir(uniforms) {
  const s = uniforms.uSunDir.value, at = (x, y, z, k, out) => skyAt(uniforms, d.set(x, y, z).normalize(), out).multiplyScalar(k), up = uniforms.skyUp.value;
  at(0, 0.8, -0.6, 1.25, up); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => up.add(at(x, 0.35, z, 0.105, c)));
  at(s.x, 0.012, s.z, 0.92, uniforms.airSun.value); at(-s.x, 0.012, -s.z, 0.92, uniforms.airFar.value);
}
// il rumore è lo stesso per vertici e punti: così roccia e nebbia si incontrano alla quota giusta
export const AIR_GLSL = `uniform vec3 skyUp,airSun,airFar; vec3 far(vec3 d){ float a=.5+.5*dot(normalize(d.xz+1e-4),normalize(uSunDir.xz)); return mix(airFar,airSun,a*a*a); }`;
export const VERTEX_NOISE_GLSL = 'uniform sampler2D ntex; float n(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(ntex,(i+f+.5)/256.,0.).r; }';
