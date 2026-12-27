// Le foto delle scene. Aprirle nella pagina la ferma (in Safari anche mezzo secondo l'una): si fa in un processo a parte,
// e alla scheda grafica arrivano a pezzi già pronti, pochi per fotogramma.
import * as THREE from 'three';
import { decode } from './decode';
import { createHelper } from './helper';
import { nextFrame, rest } from './pace';

const PIECE = 1.5e6, ask = createHelper(() => new Worker(new URL('./decode.worker.js', import.meta.url), { type: 'module' }));
// how: { flip, mono: un solo canale, cut: ritaglio con trasparenza }
export async function pixels(url, how = {}) {
  const done = await ask({ url: new URL(url, window.location.href).href, how });
  if (done.missing) throw new Error(done.missing);
  if (done.out) return done.out;
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return decode(await r.blob(), how);
}
// Una foto da caricare con upload(). Si può già usare nei materiali: i punti arrivano quando si compie t.userData.here.
export function photo(url, how) {
  const t = new THREE.DataTexture(null, 1, 1, how?.mono ? THREE.RedFormat : THREE.RGBAFormat);
  Object.assign(t, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, unpackAlignment: how?.mono ? 1 : 4 });
  t.userData.here = pixels(url, how).then((p) => { t.image = { data: null, width: p.width, height: p.height }; t.userData.pixels = p; return t; });
  t.userData.here.catch(() => {});                                                // l'errore lo riceve chi aspetta la foto
  return t;
}
// Da scorrere un passo per volta; alla fine la foto è solo sulla scheda grafica.
export function* upload(r, t) {
  const p = t.userData.pixels; t.userData.pixels = null; t.needsUpdate = true;
  if (!p) { r.initTexture(t); return; }
  // Si riserva solo la misura piena, senza miniature: già riservate, Safari le azzererebbe col processore, fino a mezzo secondo di fermo.
  // three lo fa per i filmati, così per un attimo la foto passa per uno.
  const own = t.internalFormat, color = t.colorSpace === THREE.SRGBColorSpace; t.source.dataReady = false;
  Object.assign(t, { generateMipmaps: false, isVideoTexture: true, update() {}, internalFormat: color ? 'SRGB8_ALPHA8' : own });
  r.initTexture(t); Object.assign(t, { generateMipmaps: true, internalFormat: own }); delete t.isVideoTexture; delete t.update;
  // I punti passano a pezzi da un'area di transito e la scheda grafica li copia in un colpo. Le foto sRGB no: su Mac, Safari e Chrome
  // lì dimenticano di convertirle (visto il 27/12/2026) e vengono troppo chiare. Quelle vanno intere, quando non si scorre: vedi send.
  const gl = r.getContext(), B = gl.PIXEL_UNPACK_BUFFER, { data } = p, way = color ? null : gl.createBuffer(), bind = () => r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(t).__webglTexture);
  if (way) {
    gl.bindBuffer(B, way); gl.bufferData(B, data.byteLength, gl.STREAM_DRAW); gl.bindBuffer(B, null); yield;
    for (let i = 0; i < data.length; i += PIECE) { gl.bindBuffer(B, way); gl.bufferSubData(B, i, data.subarray(i, i + PIECE)); gl.bindBuffer(B, null); yield; }
  }
  bind(); [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 1]].forEach(([k, v]) => gl.pixelStorei(k, v));
  if (way) gl.bindBuffer(B, way);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, p.width, p.height, t.format === THREE.RedFormat ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, way ? 0 : data);
  if (way) { gl.bindBuffer(B, null); gl.deleteBuffer(way); }
  r.state.unbindTexture(); yield;
  bind(); gl.generateMipmap(gl.TEXTURE_2D); r.state.unbindTexture();
}
// Carica senza fretta: due passi per fotogramma, uno solo per le foto pesanti, mai due foto insieme. calm: fino a che ora le foto pesanti possono aspettare che lo scorrimento si fermi.
export async function send(r, t, calm = 0) {
  await t.userData.here; const heavy = t.colorSpace === THREE.SRGBColorSpace; if (heavy) await rest(calm);
  let n = 0; for (const it = upload(r, t); !it.next().done;) if (heavy || ++n % 2 === 0) await nextFrame();
  await nextFrame();
  return t;
}
