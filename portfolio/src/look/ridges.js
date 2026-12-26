import * as THREE from 'three';
import { DONE_GLSL, FILM_GLSL, LIGHT_GLSL, NOISE_GLSL } from './film';
import { SKY_GLSL } from './sky';

// Montagne nella foschia: creste a strati, una valle dove cala il sole, boschi sui pendii.
// ridges(punto, occhio) = colore in luce lineare e copertura.
export const RIDGES_GLSL = `
 float rid(float x){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*(1.-abs(2.*n(vec2(x,3.7+float(i)*5.))-1.)); x=x*2.07+11.3; a*=.47; } return s; }
 float firs(float x,float c,float H){ float m=0.; for(int k=-1;k<2;k++){ float i=floor(x/c)+float(k), r=h(vec2(i,c*91.)), f=x-(i+.5+(r-.5)*.7)*c, ht=H*(.45+.75*h(vec2(i,7.))), wd=ht*.24; float y=ht*(1.-abs(f)/wd); y+=.10*ht*(abs(fract(y/ht*7.)-.5)-.25); m=max(m,y); } return m; }
 vec4 ridges(vec3 p,vec3 eye){ if(p.y>13.5) return vec4(0.); vec3 d=normalize(p-eye); vec3 hz=haze(d); float xs=uSunDir.x/-uSunDir.z*66., y=p.y, px=max(fwidth(y),.02); float a=0.; vec3 c=hz; float gl=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.),24.);
  for(int i=0;i<5;i++){ float k=float(i), q=k/4.; float x=p.x+eye.x*(k*.9)+k*37.; float val=smoothstep(0.,mix(30.,52.,q),abs(p.x-xs+(k-2.)*2.2)); float H=mix(11.5,3.0,pow(q,.8)); float top=H*(.16+.84*val)*(.35+.85*rid(x*mix(.032,.055,q)))+.25;
   if(i>2&&y<top+2.2){ float g=.30+1.05*smoothstep(.25,.75,n(vec2(x*.33,k*9.)))*(.6+.4*n(vec2(x*1.3,k))); if(i==3) top+=g*max(firs(x,.21,.66),firs(x+5.,.15,.50)); else top=top*.62+.30*g+g*max(max(firs(x,.36,1.25),firs(x+9.,.25,1.0)),firs(x+4.,.17,.66)); } if(y>top+px) continue;
   float m=smoothstep(px,-px,y-top); vec3 tint=mix(vec3(FAR),vec3(CLOSE),pow(q,.85)); vec3 sh=hz*tint*(1.+.30*gl*(1.-q)); float face=n(vec2(x*.5+y*.35,y*.55+k))*.5+n(vec2(x*1.4-y*.6,y*1.3))*.3; sh*=1.+(.16*(1.-q))*(face-.4);
   float depth=top-y; float fg=smoothstep(mix(6.5,1.7,q),0.,y-(n(vec2(x*.10+t*(.012+.01*q),y*.30+k*3.))*.6+n(vec2(x*.27-t*.01,y*.7+k))*.32-.42)*mix(5.,2.2,q)); sh=mix(sh,hz*1.03,fg*mix(.86,.62,q)); c=mix(c,sh,m); a=max(a,m); }
  float bank=smoothstep(2.4,.2,y-(fbm(vec2(p.x*.06+t*.015,y*.5+t*.008))-.40)*3.4); c=mix(c,hz*1.03,bank*.72); a=max(a,bank*.72); float lo=smoothstep(.95,.05,y); c=mix(c,hz*1.02,lo); a=max(a,lo);
  return vec4(c,a); }`;

// tint: lontane e vicine. Al tramonto virano al viola, a mezzogiorno all'azzurro.
export function createRidges({ uniforms, distance = 62, tint = ['.80,.74,.80', '.20,.20,.25'] }) {
  const object = new THREE.Mesh(new THREE.PlaneGeometry(320, 30).translate(0, 15, -distance), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: 'uniform float mir; varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; p.y*=mir; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `varying vec3 w; uniform vec3 uEye; ${LIGHT_GLSL} ${NOISE_GLSL} ${FILM_GLSL} ${DONE_GLSL} ${SKY_GLSL} ${RIDGES_GLSL.replace('FAR', tint[0]).replace('CLOSE', tint[1])} void main(){ vec4 c=ridges(w,uEye); if(c.a<.002) discard; gl_FragColor=vec4(done(c.rgb),c.a); }`,
  }));
  object.frustumCulled = false;
  return { object, dispose() { object.geometry.dispose(); object.material.dispose(); } };
}
