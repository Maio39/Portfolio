// Solo per le prove: una scheda grafica e un foglio da disegno finti, quanto basta a caricare le foto.
export const fakeGpu = () => ({ initTexture() {}, getContext: () => new Proxy({}, { get: () => () => {} }), state: { bindTexture() {}, unbindTexture() {} }, properties: { get: () => ({}) } });
export const FakeSheet = class { getContext(kind) { return kind === '2d' ? { drawImage() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(128) }) } : null; } };
