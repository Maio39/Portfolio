// Da file a punti di colore (RGBA, o un solo canale). Gira nel processo a parte; se manca, nella pagina.
const RAW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
const surface = (w, h) => { if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Le foglie ritagliate hanno colore anche dove sono trasparenti, e serve ai bordi: il disegno 2D lo perderebbe, WebGL no.
function exact(image) {
  const { width: w, height: h } = image, gl = surface(w, h).getContext('webgl2'); if (!gl?.readPixels) return null;
  const t = gl.createTexture(), f = gl.createFramebuffer(), data = new Uint8Array(w * h * 4);
  gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data); const ok = gl.getError() === 0; gl.getExtension('WEBGL_lose_context')?.loseContext();
  return ok ? data : null;
}
export async function decode(blob, { flip = false, mono = false, cut = false } = {}) {
  const image = await createImageBitmap(blob, flip ? { ...RAW, imageOrientation: 'flipY' } : RAW), { width, height } = image;
  let data = cut ? exact(image) : null;
  if (!data) {
    const g = surface(width, height).getContext('2d', { willReadFrequently: true }); g.drawImage(image, 0, 0);
    data = new Uint8Array(g.getImageData(0, 0, width, height).data.buffer);
  }
  image.close();
  if (mono) { const one = new Uint8Array(width * height); for (let i = 0; i < one.length; i++) one[i] = data[i * 4]; data = one; }
  return { data, width, height };
}
