import * as THREE from 'three';
import { DONE_GLSL, FILM_GLSL, LIGHT_GLSL, NOISE_GLSL } from './film';

// Il cielo comune, con i colori dell'ora (day.js). sky(direzione, morbidezza): morbidezza 0 mostra il disco del sole.
// haze(direzione): il colore dell'aria lontana. Si usa insieme a LIGHT_GLSL.
export const SKY_GLSL = `uniform vec3 uGlow,uDusk,uGlowMid,uDuskMid,uZenith; uniform float uNight,uBreath;
 vec3 sky(vec3 d,float soft){ float y=max(d.y,0.), c=max(dot(d,uSunDir),0.), az=.5+.5*dot(normalize(d.xz+1e-4),normalize(uSunDir.xz));
  vec3 k=mix(mix(uDusk,uGlow,pow(az,3.)),mix(uDuskMid,uGlowMid,az*az),smoothstep(.0,.16,y)); k=mix(k,uZenith,smoothstep(.05,.46,y));
  vec3 warm=uGlow*vec3(.91,1.05,1.), disc=uGlow*vec3(.91,1.38,1.75); k+=warm*(pow(c,8.)*.32+pow(c,60.)*.55)*(1.+.55*uBreath);
  k+=(disc*pow(c,mix(1400.,90.,soft))*mix(2.4,1.1,soft)+disc*smoothstep(.99982,.99990,c)*9.*(1.-soft))*(1.-uNight);
  return k*(1.+.16*uBreath); }
 vec3 haze(vec3 d){ return sky(normalize(vec3(d.x,.012,d.z)),1.)*.92; }`;

// Nell'acqua si riflette solo il loro chiarore: mosse dalle onde diventerebbero puntini.
// Stelle tonde e ferme, grandi quanto un punto dello schermo a ogni risoluzione, più una Via Lattea appena accennata.
const STARS_GLSL = `vec3 stars(vec3 d){ vec2 q=vec2(atan(d.x,-d.z),asin(clamp(d.y,0.,1.))); vec3 c=vec3(0.); float cell=26.;
  if(mir>0.) for(int l=0;l<3;l++){ vec2 p=q*cell, i=floor(p), f=p-i; float r=h(i+float(l)*31.), px=max(length(dFdx(p))+length(dFdy(p)),1e-4)*.5; vec2 o=.2+.6*vec2(h(i+7.1),h(i+13.7)); float m=pow(r,mix(16.,8.,float(l)*.5)), s=length(f-o)/(px*(.62+.75*m));
    float twinkle=1.+.16*sin(t*(.8+1.7*h(i+3.))+r*90.); c+=mix(vec3(1.,.82,.62),vec3(.72,.84,1.),h(i+5.))*m*exp(-s*s*1.1)*twinkle*(l==0?1.7:l==1?.75:.32); cell*=2.1; }
  float band=dot(d,normalize(vec3(.62,.60,.50))); float milk=exp(-band*band*26.)*(.35+.9*fbm(q*vec2(5.,7.)+3.)); return c*(1.+milk*.6)+vec3(.030,.034,.052)*milk; }`;

// Cielo a tutto schermo: nuvole tinte dal sole, stelle di notte.
export function createSky({ uniforms }) {
  const inv = { value: new THREE.Matrix4() }, object = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, uniforms: { ...uniforms, inv },       // in fondo a tutto: dove c'è già una pietra non si calcola
    vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 u; uniform mat4 inv; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${SKY_GLSL} ${STARS_GLSL}
      void main(){ vec4 a=inv*vec4(u,1.,1.); vec3 d=normalize(a.xyz/a.w-cameraPosition); if(d.y*mir<-.06){ gl_FragColor=vec4(0.,0.,0.,1.); return; } d.y=max(d.y*mir,0.); vec3 c=sky(d,0.);
        vec2 q=d.xz/(d.y+.11); q=vec2(q.x*.42+t*.004,q.y*.75); float w1=fbm(q*1.1+vec2(3.,1.)), f=fbm(q*vec2(1.3,2.6)+w1*1.5+vec2(t*.006,0.)), k=smoothstep(.47,.80,f)*smoothstep(.015,.14,d.y)*smoothstep(.75,.25,d.y);
        float lit=pow(max(dot(d,uSunDir),0.),5.), edge=smoothstep(.80,.50,f); c=mix(c,mix(uDusk*.7,uGlow*vec3(1.02,1.14,1.8),clamp(lit*1.1+.25*edge,0.,1.))*mix(1.,1.35,edge*lit),k*.66);
        if(uNight>.01) c+=stars(d)*smoothstep(.03,.30,d.y)*uNight*uNight*(1.-k*.85);
        gl_FragColor=vec4(done(c),1.); }`,
  }));
  object.frustumCulled = false;
  return { object, update(camera) { inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); }, dispose() { object.geometry.dispose(); object.material.dispose(); } };
}
