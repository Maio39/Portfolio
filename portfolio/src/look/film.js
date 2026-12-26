// La stessa "pellicola" per ogni scena: resa della luce, bordi scuri, grana.
export const NOISE_GLSL = `
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }`;

// Lo stesso rumore letto da un'immagine: per le scene con molti materiali costa molto meno.
export const FAST_NOISE_GLSL = `uniform sampler2D ntex;
float n(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureGrad(ntex,(i+f+.5)/256.,dFdx(p)/256.,dFdy(p)/256.).r; }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }`;

// tone: da luce lineare a colore da schermo. film: ultimo passaggio, su colori da schermo.
export const TONE_GLSL = 'vec3 tone(vec3 c){ c*=.60; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }';
export const filmGLSL = (grain = '.015') => `
${TONE_GLSL}
float grain(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 film(vec3 c,vec2 uv,float t){ c*=mix(.62,1.,smoothstep(1.3,.38,length((uv-.5)*vec2(1.2,1.05)))); return c+(grain(vec3(floor(gl_FragCoord.xy),floor(mod(t,64.)*24.)))-.5)*${grain}; }`;
export const FILM_GLSL = filmGLSL();

// lift: anche di notte filo e aereo restano leggibili. Di giorno non cambia nulla.
export const LIFT_GLSL = 'vec3 lift(vec3 c,float least){ return c*max(1.,least/max(dot(c,vec3(.2126,.7152,.0722)),.001)); }';

// La lanterna: luce calda che si spegne con la distanza. Il suo serbatoio e il passaporto (uPage: dal mondo alla pagina, bordi a 1) fanno ombra.
// lamp(punto, normale, avvolgenza) = luce che arriva. Con uLamp.w = 0 non costa nulla.
export const LAMP_GLSL = `uniform vec4 uLamp; uniform mat4 uPage;
vec3 lamp(vec3 w,vec3 n,float wrap){ if(uLamp.w<.001) return vec3(0.); vec3 l=uLamp.xyz-w; float d=length(l); l/=d; float s=smoothstep(.34,.66,length(l.xz));
  vec3 a=(uPage*vec4(w,1.)).xyz, b=(uPage*vec4(uLamp.xyz,1.)).xyz; if(a.z<-.012&&b.z>0.){ vec2 q=abs(mix(a.xy,b.xy,a.z/(a.z-b.z))); s*=smoothstep(.86,1.16,max(q.x,q.y)); }
  return vec3(1.,.50,.17)*uLamp.w*.62*max((dot(n,l)+wrap)/(1.+wrap),0.)*s/(d*d+.03); }`;

export const LIGHT_GLSL = 'uniform float t,mir,uExposure; uniform vec2 res; uniform vec3 uVeil,uHaze,uSun,uShade,uSunDir;';

// Chiusura di filo e aereo. Ogni scena fornisce la propria aria: vec3 air(vec3 colore, vec3 mondo, float distanza).
// Nel riflesso (mir < 0) resta luce lineare: la pellicola passa una volta sola, sull'acqua.
export const finishGLSL = (airGLSL) => `${airGLSL}
vec3 finish(vec3 c,vec3 w,float z){ c*=uExposure; if(mir<0.) return c; return film(air(tone(c),w,z),gl_FragCoord.xy/res,t); }`;

// Lo stesso per le superfici che calcolano da sé la propria aria (cielo, pietre, montagne, acqua).
export const DONE_GLSL = 'vec3 done(vec3 c){ c*=uExposure; if(mir<0.) return c; return film(tone(c),gl_FragCoord.xy/res,t); }';
