// L'immagine del bosco: volume di luce nella nebbia, scena, somma dei fotogrammi, chiarore e pellicola.
import * as THREE from 'three';
import { TONE_GLSL, filmGLSL } from '../../look/film';
import { SUN } from './place';

const FAR = 62, POW = 1.6;
const flatCam = new THREE.Camera(), VERTEX = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const RAY = 'uniform mat4 inv; vec3 ray(vec2 u){ vec4 q=inv*vec4(u*2.-1.,1.,1.); return normalize(q.xyz/q.w-cam); }';
const BICUBIC = `vec4 cubic(sampler2D a,vec2 v,vec2 size){ vec2 p=v*size, c=floor(p-.5)+.5, f=p-c, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w12=w1+w2, p0=(c-1.)/size, p3=(c+2.)/size, p12=(c+w2/w12)/size; vec4 s=vec4(0.); float w=0., k;
    k=w12.x*w0.y; s+=textureLod(a,vec2(p12.x,p0.y),0.)*k; w+=k; k=w0.x*w12.y; s+=textureLod(a,vec2(p0.x,p12.y),0.)*k; w+=k; k=w12.x*w12.y; s+=textureLod(a,p12,0.)*k; w+=k; k=w3.x*w12.y; s+=textureLod(a,vec2(p3.x,p12.y),0.)*k; w+=k; k=w12.x*w3.y; s+=textureLod(a,vec2(p12.x,p3.y),0.)*k; w+=k; return s/w; }`;

// La nebbia è una griglia di celle davanti alla telecamera: colonne, righe, profondità. Ogni materiale la legge con haze().
export function createFog(small) {
  const size = small ? [80, 160, 32] : [240, 135, 48];
  return { size, uniforms: { fvol: { value: null }, fres: { value: new THREE.Vector2() } },
    glsl: `uniform highp sampler3D fvol; uniform vec2 fres; vec4 haze(vec2 px,float r){ return textureLod(fvol,vec3(px/fres,pow(min(r/${FAR.toFixed(1)},1.),${(1 / POW).toFixed(4)})-.5/${size[2]}.),0.); }
  vec3 grade(vec3 c){ c*=.85; c*=mix(vec3(1.),vec3(1.12,.885,.62),smoothstep(.02,.7,dot(c,vec3(.33)))); c=tone(c); return max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08),0.); }`, }; }

export function createPicture({ scene, camera, sun, small, fog, light, ntex }) {
  const sheet = new THREE.PlaneGeometry(2, 2), passes = [], targets = [];
  const full = (fragmentShader, uniforms) => {
  const q = new THREE.Scene(), m = new THREE.Mesh(sheet, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: VERTEX, fragmentShader }));
  m.frustumCulled = false;
  q.add(m);
  passes.push(q);
  return q;
};
  const keep = (t) => { targets.push(t); return t; },
  flat = (o) => keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o })),
  smooth = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const [VX, VY, NZ] = fog.size,
  vol3 = () => {
    const t = keep(new THREE.WebGL3DRenderTarget(VX, VY, NZ, { depthBuffer: false }));
    Object.assign(t.texture, { ...smooth, type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: false });
    return t;
  },
  lit = vol3(),
  sum = vol3();
  fog.uniforms.fvol.value = sum.texture;
  const rt = flat({ ...smooth, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }),
  hist = [0, 1].map(() => flat({ ...smooth, depthBuffer: false })),
  glow = [0, 1].map(() => flat({ depthBuffer: false }));
  const inv = { value: new THREE.Matrix4() }, cam = { value: camera.position }, res = { value: new THREE.Vector2() }, time = light.t, layer = { value: 0 };
  // Bosco e sole sono fermi: dove arriva la luce si calcola una volta sola, con cura, e poi si rilegge sempre uguale.
  // Niente campioni a caso, quindi niente puntini né tremolio.
  const BX = small ? 256 : 448,
  BZ = small ? 40 : 64,
  SPAN = sun.userData.span,
  one3 = () => {
    const t = keep(new THREE.WebGL3DRenderTarget(BX, BX, BZ, { depthBuffer: false })), x = t.texture;
    x.type = THREE.UnsignedByteType;
    x.format = THREE.RedFormat;
    x.minFilter = x.magFilter = THREE.LinearFilter;
    x.generateMipmaps = false;
    return t;
  },
  sunny = one3(),
  sunny0 = one3();
  // i due calcoli della luce si scrivono subito, così si compilano insieme agli altri e non al momento di usarli
  const l = { value: 0 }, shade = { value: null }, side = small ? 4 : 6, a = full(`varying vec2 u; uniform sampler2D sm; uniform float l; float unpack(vec4 v){ return dot(v,vec4(255./256.*vec4(1.,1./256.,1./65536.,1./16777216.))); }
  void main(){ float h=${((SPAN[1] - SPAN[0]) / BZ).toFixed(7)}, z=${SPAN[0].toFixed(6)}+h*(l+.5), s=0.; for(int j=0;j<${side};j++) for(int i=0;i<${side};i++) s+=clamp((unpack(texture2D(sm,u+((vec2(float(i),float(j))+.5)/${side}.-.5)*1.5/${BX}.))-z)/h+.5,0.,1.); gl_FragColor=vec4(s/${side * side}.); }`, { sm: shade, l });
  const sx = (0.06 / SPAN[2]) * BX,
    sy = (0.06 / SPAN[3]) * BX,
    b = full(`uniform highp sampler3D v; uniform float l; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float s=0.,w=0.; for(int j=-3;j<=3;j++) for(int i=-3;i<=3;i++){ vec2 o=vec2(float(i),float(j)); float g=exp(-.5*(o.x*o.x/${(sx * sx).toFixed(4)}+o.y*o.y/${(sy * sy).toFixed(4)})); s+=g*texelFetch(v,ivec3(clamp(p+ivec2(i,j),ivec2(0),ivec2(${BX - 1})),int(l+.5)),0).r; w+=g; } gl_FragColor=vec4(s/w); }`, { v: { value: sunny0.texture }, l });
  const bakeSteps = (r) => {
  shade.value = sun.shadow.map.texture;
  const jobs = [[sunny0, a], [sunny, b]].flatMap(([t, q]) => Array.from({ length: BZ }, (_, i) => [t, q, i]));
  return Array.from({ length: Math.ceil(jobs.length / 16) }, (_, n) => () => jobs.slice(n * 16, n * 16 + 16).forEach(([t, q, i]) => { l.value = i; r.setRenderTarget(t, i); r.render(q, flatCam); }));
};
  const inject = full(`varying vec2 u; uniform sampler2D ntex; uniform highp sampler3D sunny; uniform mat4 shm; uniform vec3 cam,S; uniform float t,layer; ${RAY} float n(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(ntex,(i+f+.5)/256.,0.).r; }
  float open(vec3 w){ vec3 s=(shm*vec4(w,1.)).xyz; vec2 e=min(s.xy,1.-s.xy); return mix(1.,textureLod(sunny,vec3(s.xy,(s.z-${SPAN[0].toFixed(6)})/${(SPAN[1] - SPAN[0]).toFixed(6)}),0.).r,smoothstep(0.,.02,min(e.x,e.y))); }
  void main(){ float a=${FAR}.*pow(layer/${NZ}.,${POW}), b=${FAR}.*pow((layer+1.)/${NZ}.,${POW}), m=(a+b)*.5; vec3 r=ray(u), q=cam+r*m; float mu=dot(r,S), g=.74, ph=.10+.9*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.16;
    float den=.013+.075*exp(-max(q.y-.1,0.)*1.5)*smoothstep(3.,11.,m)*(.35+1.1*n(q.xz*.5+vec2(3.+t*.05,q.y*.8+t*.02))), lit=0.; vec2 px=.5/vec2(${VX}.,${VY}.); vec3 d0=ray(u+px*vec2(-1.,-.4)), d1=ray(u+px*vec2(.4,-1.)), d2=ray(u+px*vec2(1.,.4)), d3=ray(u+px*vec2(-.4,1.));
    for(int i=0;i<3;i++){ float k=mix(a,b,(float(i)+.5)/3.); lit+=open(cam+d0*k)+open(cam+d1*k)+open(cam+d2*k)+open(cam+d3*k); } lit/=12.;
    vec3 li=vec3(1.,.61,.29)*5.4*ph*lit+vec3(.36,.30,.20)*.45+vec3(.60,.38,.18)*pow(max(mu,0.),4.)*.55; gl_FragColor=vec4(li,den*(b-a)); }`, { inv, cam, layer, t: time, S: { value: SUN }, sunny: { value: sunny.texture }, shm: { value: sun.shadow.matrix }, ntex });
  const gather = full(`uniform highp sampler3D v; uniform float layer; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec3 A=vec3(0.); float T=1.; int k=int(layer+.5); for(int i=0;i<=k;i++){ vec4 s=texelFetch(v,ivec3(p,i),0); float e=exp(-s.a); A+=T*(1.-e)*s.rgb; T*=e; } gl_FragColor=vec4(A,T); }`, { v: { value: lit.texture }, layer });
  {
    const m = new THREE.Mesh(sheet, new THREE.ShaderMaterial({ depthWrite: false, uniforms: { ...fog.uniforms, inv, cam, S: { value: SUN } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,.99999,1.); }', fragmentShader: `varying vec2 u; uniform vec3 cam,S; ${RAY} ${TONE_GLSL} ${fog.glsl} void main(){ vec4 m=haze(gl_FragCoord.xy,${FAR}.); float mu=max(dot(ray(u),S),0.); gl_FragColor=vec4(grade(m.rgb+m.a*vec3(1.18,.79,.44)*(.55+1.6*pow(mu,6.)+7.*pow(mu,220.))),1.); }` }));
    m.frustumCulled = false;
    m.renderOrder = 80;
    m.material.transparent = false;
    scene.add(m);
  }
  // Ogni fotogramma guarda il bosco da un punto spostato di una frazione di pixel. Qui si somma ai precedenti,
  // seguendo dove ogni punto si trovava prima: la definizione cresce fino a quella dello schermo e i bordi si levigano.
  const hview = { value: null },
  T3 = { cur: { value: rt.texture }, old: { value: null }, dep: { value: rt.depthTexture }, invJ: { value: new THREE.Matrix4() }, prev: { value: new THREE.Matrix4() }, shift: { value: new THREE.Vector3() }, hopA: { value: new THREE.Vector3() }, hopB: { value: new THREE.Vector3() }, jit: { value: new THREE.Vector2() }, ires: res, ores: { value: new THREE.Vector2() }, rest: { value: 0 }, fresh: { value: 1 } };
  const gatherUp = full(`varying vec2 u; uniform sampler2D cur,old; uniform highp sampler2D dep; uniform mat4 invJ,prev; uniform vec3 shift,hopA,hopB; uniform vec2 jit,ires,ores; uniform float rest,fresh; ${BICUBIC}
  vec3 yc(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); } vec3 rgb(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }
  void main(){ vec2 p=u*ires+jit; ivec2 q=ivec2(floor(p)), top=ivec2(ires)-1; vec3 sum=vec3(0.), m1=vec3(0.), m2=vec3(0.); float w=0., best=0., near=1., paper=1.; vec2 at=u; vec3 lo=vec3(9.), hi=vec3(-9.);
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 k=clamp(q+ivec2(i,j),ivec2(0),top); vec4 s=texelFetch(cur,k,0); vec3 c=yc(s.rgb); vec2 o=vec2(q+ivec2(i,j))+.5-p; float g=exp(-dot(o,o)*2.3); sum+=c*g; w+=g; best=max(best,exp(-dot(o,o)*ores.x/ires.x*2.2)); m1+=c; m2+=c*c; lo=min(lo,c); hi=max(hi,c); float d=texelFetch(dep,k,0).r; if(d<near){ near=d; at=(vec2(k)+.5)/ires; } paper=min(paper,s.a); } vec3 hop=vec3(0.); if(paper>.37&&paper<.47){ hop=paper<.42?hopA:hopB; paper=.86; } float still=rest*smoothstep(.86,.98,paper);
    float own=texelFetch(dep,clamp(q,ivec2(0),top),0).r; vec3 now=sum/w, soft=yc((textureLod(cur,(p+vec2(.5,.2))/ires,0.).rgb+textureLod(cur,(p+vec2(-.2,.5))/ires,0.).rgb+textureLod(cur,(p+vec2(-.5,-.2))/ires,0.).rgb+textureLod(cur,(p+vec2(.2,-.5))/ires,0.).rgb)*.25); m1/=9.;  vec3 sd=sqrt(max(m2/9.-m1*m1,0.));
    vec4 h=invJ*vec4(vec3(at,near)*2.-1.,1.); vec3 wp=h.xyz/h.w+(paper<.5?shift:hop); vec4 a=prev*vec4(wp,1.); vec4 b=invJ*vec4(vec3(at,near)*2.-1.,1.); vec2 back=a.xy/a.w*.5+.5, was=back+(u-(at-jit/ires)); vec2 mid=(vec2(clamp(q,ivec2(0),top))+.5)/ires; vec4 ho=invJ*vec4(vec3(mid,own)*2.-1.,1.), bo=prev*vec4(ho.xyz/ho.w,1.); vec2 alone=bo.xy/bo.w*.5+.5+(u-(mid-jit/ires)); float edge=paper<.5||dot(hop,hop)>0.?0.:smoothstep(.35,1.3,length((alone-was)*ires));
    if(fresh>.5||any(lessThan(was,vec2(0.)))||any(greaterThan(was,vec2(1.)))){ gl_FragColor=vec4(max(rgb(mix(soft,now,still)),0.),best); return; }
    vec4 o=cubic(old,was,ores); still*=smoothstep(6.,9.,o.a); float quick=1.-smoothstep(.60,.72,paper), soft9=1.-smoothstep(.86,.98,paper), fast=1.-smoothstep(.70,.84,paper); float low=99.; ivec2 w0=ivec2(floor(was*ores-.5)), wt=ivec2(ores)-1; for(int j=-1;j<=2;j++) for(int i=-1;i<=2;i++) low=min(low,texelFetch(old,clamp(w0+ivec2(i,j),ivec2(0),wt),0).a); float trust=smoothstep(.1,.9,low); vec3 oc=yc(max(o.rgb,0.)), e=sd*mix(1.25,5.,still)+mix(0.,.02,still), tight=clamp(oc,max(m1-e,mix(lo,vec3(-1.),still)),min(m1+e,mix(hi,vec3(2.),still))); float off=length(oc-tight), n=min(max(o.a,0.),mix(9.,70.,still))*mix(trust,1.,still)*exp(-off*mix(mix(2.2,16.,fast),1.5,still)); if(paper<.6) n=min(n,3.); else n*=1.-.85*fast; n*=1.-edge*(1.-still); best=mix(mix(.6,max(best,.22),smoothstep(3.,9.,n)),best,still);
    now=mix(mix(soft,now,smoothstep(1.,6.,n)),now,still); vec3 c=(tight*n+now*best)/(n+best+1e-4); gl_FragColor=vec4(max(rgb(c),0.),mix(min(min(n+best,80.),mix(mix(80.,6.,soft9),.4,quick)),.06,edge*(1.-still))); }`, T3);
  const down = full('varying vec2 u; uniform sampler2D a; uniform vec2 res; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) for(int j=0;j<4;j++) c+=texture2D(a,u+(vec2(float(i),float(j))-1.5)*2./res).rgb; c/=16.; gl_FragColor=vec4(c*c*smoothstep(.70,1.,dot(c,vec3(.33))),1.); }', { a: hview, res });
  const kdir = { value: new THREE.Vector2() },
  ktex = { value: null },
  blur = full('varying vec2 u; uniform sampler2D a; uniform vec2 k; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=-7;i<=7;i++){ float x=float(i)*2.+.5, g=exp(-x*x/70.); c+=texture2D(a,u+k*x).rgb*g; w+=g; } gl_FragColor=vec4(c/w,1.); }', { a: ktex, k: kdir });
  // dalla misura di lavoro ai pixel dello schermo: ingrandimento netto (bicubico) e contrasto fine sui dettagli
  const final = full(`varying vec2 u; uniform sampler2D a,gl; uniform vec2 ores; uniform float t; ${filmGLSL('.004')}
  void main(){ vec2 e=1./ores; vec4 q=texture2D(a,u); float know=(q.a+texture2D(a,u+vec2(1.5,.5)*e).a+texture2D(a,u+vec2(-.5,1.5)*e).a+texture2D(a,u+vec2(-1.5,-.5)*e).a+texture2D(a,u+vec2(.5,-1.5)*e).a)*.2, sure=smoothstep(2.,7.,know); vec3 c=q.rgb, n0=texture2D(a,u+vec2(0.,e.y)).rgb, n1=texture2D(a,u-vec2(0.,e.y)).rgb, n2=texture2D(a,u+vec2(e.x,0.)).rgb, n3=texture2D(a,u-vec2(e.x,0.)).rgb, lo=min(c,min(min(n0,n1),min(n2,n3))), hi=max(c,max(max(n0,n1),max(n2,n3))), room=(hi-lo)*.25;
    c=clamp(c+(c-(n0+n1+n2+n3)*.25)*0.90*sure,lo-room,hi+room); c=mix((q.rgb*2.+n0+n1+n2+n3)/6.,c,smoothstep(.6,4.,know)); c=1.-(1.-clamp(c,0.,1.))*(1.-texture2D(gl,u).rgb*vec3(.26,.19,.10)); c*=mix(vec3(1.),vec3(1.,.955,.895),smoothstep(.30,.90,dot(c,vec3(.3,.59,.11))));   // luci dorate come all'alba e al lago, non giallo-verdi
    gl_FragColor=vec4(film(c,u,0.),1.); }`, { a: hview, gl: { value: glow[0].texture }, ores: T3.ores, t: time });

  const to = (r, t, s, c = flatCam) => { r.setRenderTarget(t); r.render(s, c); };
  const halton = (i, b) => { let f = 1, n = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; n += f * (i % b); } return n; },
  VP = new THREE.Matrix4(),
  OLDVP = new THREE.Matrix4(),
  PM = new THREE.Matrix4(),
  was = new THREE.Vector3();
  let beat = 0;
  return {
    target: rt, height: () => res.value.y, passes: () => passes.map((q) => [q, flatCam, undefined, q === final ? null : rt]), bakeSteps,
    // il disegno del bosco a W x H, lo schermo a OW x OH
    resize(W, H, OW, OH) {
      rt.setSize(W, H); hist.forEach((x) => x.setSize(OW, OH)); glow.forEach((x) => x.setSize(Math.ceil(W / 8), Math.ceil(H / 8)));
      T3.ores.value.set(OW, OH); T3.fresh.value = 1; res.value.set(W, H); fog.uniforms.fres.value.set(W, H); light.res.value.set(W, H);
    },
    // fuori vista: si tengono solo sole e nebbia già calcolati
    rest() { [rt, ...hist, ...glow].forEach((x) => x.setSize(4, 4)); },
    restart() { T3.fresh.value = 1; },
    // moved: l'aereo; hops(a, b): di quanto si sono spostati i due cervi
    render(r, moved, hops) {
      beat++; inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      for (const [t, q] of [[lit, inject], [sum, gather]]) for (let i = 0; i < NZ; i++) { layer.value = i; r.setRenderTarget(t, i); r.render(q, flatCam); }
      PM.copy(camera.projectionMatrix); VP.multiplyMatrices(PM, camera.matrixWorldInverse); const k = 1 + (beat % 24), jx = halton(k, 2) - 0.5, jy = halton(k, 3) - 0.5, { x: W, y: H } = res.value;
      camera.projectionMatrix.elements[8] -= 2 * jx / W;
      camera.projectionMatrix.elements[9] -= 2 * jy / H;
      T3.jit.value.set(jx, jy);
      T3.invJ.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();
      to(r, rt, scene, camera); camera.projectionMatrix.copy(PM);
      let move = 0; for (let i = 0; i < 16; i++) move += Math.abs(VP.elements[i] - OLDVP.elements[i]); T3.rest.value = move < 2e-4 ? Math.min(1, T3.rest.value + 0.1) : 0;
      T3.prev.value.copy(OLDVP);
      T3.shift.value.subVectors(was, moved);
      hops(T3.hopA.value, T3.hopB.value);
      T3.old.value = hist[0].texture;
      to(r, hist[1], gatherUp);
      hist.reverse();
      hview.value = hist[0].texture;
      T3.fresh.value = 0;
      OLDVP.copy(VP);
      was.copy(moved);
      to(r, glow[0], down); ktex.value = glow[0].texture; kdir.value.set(8 / W, 0); to(r, glow[1], blur); ktex.value = glow[1].texture; kdir.value.set(0, 8 / H); to(r, glow[0], blur);
      to(r, null, final);
    },
    dispose() { targets.forEach((t) => { t.depthTexture?.dispose(); t.dispose(); }); passes.forEach((q) => q.children[0].material.dispose()); sheet.dispose(); },
  };
}
