// Erba d'alta quota: ciuffi bassi e mezzi secchi, mossi dal vento.
import * as THREE from 'three';
import { DONE_GLSL, FILM_GLSL, LIGHT_GLSL } from '../../look/film';
import { dice } from '../forest/place';
import { AIR_GLSL } from './air';
import { CAIRNS, GEAR, bandOf, crest, ground } from './place';
import { green } from './land';
import { SHADE_GLSL } from './rock';

function tuft(blades, seed, wide = 1) {
  const { rr, rnd } = dice(seed), P = [], K = [], I = [], cuts = wide > 1 ? [0, 1] : [0, 0.55, 1];
  for (let b = 0; b < blades; b++) {
    const a = rnd() * 6.283, r = 0.055 * Math.sqrt(rnd()), x = Math.cos(a) * r, z = Math.sin(a) * r, h = rr(0.07, 0.19), out = rr(0.02, 0.13), t = a + rr(-0.8, 0.8), ox = Math.cos(t), oz = Math.sin(t), w = rr(0.0017, 0.0034) * wide, hue = rnd(), n = P.length / 3;
    cuts.forEach((k) => { const y = h * (k - 0.22 * k * k * (out / 0.13)), q = out * k * k, e = w * (1 - k); for (const g of k === 1 ? [0] : [-1, 1]) { P.push(x + ox * q - oz * e * g, y, z + oz * q + ox * e * g); K.push(k, hue, g); } });
    if (cuts.length === 3) I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); else I.push(n, n + 1, n + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}

// Un gruppo per tratto di crinale, in due versioni: fili veri da vicino, pochi e più larghi da lontano.
export async function createGrass({ uniforms, small, pause }) {
  const count = small ? 1500 : 4600, { rr, rnd } = dice(41), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), lean = new THREE.Vector3(), bands = [];
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms,
    vertexShader: `attribute vec3 k; attribute float info; varying vec3 w,q; varying float s,sh; uniform vec3 uEye; uniform float thin; ${LIGHT_GLSL} ${SHADE_GLSL} void main(){ q=k; s=info; vec4 a=instanceMatrix*vec4(0.,0.,0.,1.); vec3 p=(instanceMatrix*vec4(position,1.)).xyz; float gust=sin(a.x*.9+a.z*.6+t*1.7)*.5+sin(a.x*.31-a.z*.4+t*.63); p.xz+=vec2(.75,.3)*k.x*k.x*(gust*.016+sin(t*5.+a.x*9.+a.z*7.+k.y*6.)*.0035);
      float d=length(p-uEye); vec3 e=normalize(cross(p-uEye,vec3(0.,1.,0.))); p+=e*k.z*max(0.,d*thin-.0022)*(1.-k.x); w=p; sh=sunlit(a.xyz+vec3(0.,.05,0.),vec3(0.,1.,0.)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 w,q; varying float s,sh; uniform vec3 uEye; ${LIGHT_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${AIR_GLSL}
      void main(){ vec3 V=w-uEye; float ds=length(V); vec3 al=mix(mix(vec3(.030,.040,.010),vec3(.100,.105,.028),q.x),vec3(.235,.175,.075),smoothstep(.45,.95,q.y*.7+s*.5)*(.35+.65*q.x));
        vec3 c=al*((skyUp*.9+far(V)*.5)*1.5*mix(.25,1.,q.x)+uSun*2.7*sh*(.62+.35*pow(max(dot(V/ds,uSunDir),0.),2.))*mix(.35,1.,q.x)); c=mix(c,far(V),(1.-exp(-ds*.0062))*.92); gl_FragColor=vec4(done(c),1.); }`,
  });
  let n = 0; const spots = [];
  for (let i = 0; i < count * 14 && n < count; i++) {
    if (i % 60 === 0) await pause();
    const d = -3 + 62 * rnd() ** 1.8, x = crest(d) + rr(-4.2, 4.2); if (rnd() > green(x, d) || CAIRNS.some((c) => Math.hypot(c.x - x, c.d - d) < 0.5) || GEAR.some((c) => Math.abs(c.x - x) < 0.3 && d > c.d - 0.75 && d < c.d + 0.25)) continue;
    const y = ground(x, d), sx = (ground(x + 0.1, d) - y) / 0.1, sd = (ground(x, d + 0.1) - y) / 0.1; if (Math.hypot(sx, sd) > 0.8) continue;
    const s = rr(0.6, 1.35) * (0.65 + 0.5 * green(x, d)); lean.set(-sx * 0.5, 1, sd * 0.5).normalize(); o.position.set(x, y - 0.012, -d); o.quaternion.setFromUnitVectors(up, lean); o.rotateY(rnd() * 6.283); o.scale.set(s * 1.25, s, s * 1.25); o.updateMatrix(); (spots[bandOf(d)] ??= []).push([o.matrix.clone(), rnd()]); n++;
  }
  const shapes = [tuft(small ? 14 : 24, 5), tuft(small ? 7 : 10, 5, 2.4)];
  spots.forEach((list, band) => { const info = new THREE.InstancedBufferAttribute(Float32Array.from(list, (q) => q[1]), 1); shapes.forEach((shape, far) => {
    const g = new THREE.BufferGeometry(); g.setIndex(shape.index); Object.entries(shape.attributes).forEach(([k, v]) => g.setAttribute(k, v)); g.setAttribute('info', info);
    const m = new THREE.InstancedMesh(g, material, list.length); list.forEach((q, i) => m.setMatrixAt(i, q[0])); bands.push({ object: m, band, far: far === 1 });
  }); });
  return { bands, dispose() { bands.forEach(({ object }) => { object.geometry.dispose(); object.dispose(); }); material.dispose(); } };
}
