// Il ritmo con cui le scene si preparano senza fermare la pagina: una fetta di lavoro per fotogramma,
// sottile mentre si scorre con una scena in vista, più ampia da fermi, larga da fermi davanti all'immagine ferma (lì nessuno vede un fotogramma perso).
let last = -1e9, since = -1e9, drawing = false;
export const stir = () => { const now = performance.now(); if (now - last > 400) since = now; last = now; };                       // chi legge sta scorrendo
export const setDrawing = (on) => { drawing = on; };                            // c'è una scena 3D in vista, o solo l'immagine ferma
export const slot = () => (performance.now() - last > 250 ? (drawing ? 12 : 28) : drawing ? 5 : 9);   // millisecondi per fotogramma
// a scheda nascosta i fotogrammi si fermano, ma il lavoro va avanti
export const nextFrame = () => new Promise((done) => { const t = setTimeout(done, 120); requestAnimationFrame((at) => { clearTimeout(t); done(at); }); });
// Mentre si scorre c'è l'immagine ferma e non si prepara niente: ogni pezzo costerebbe uno scatto. Si riprende appena ci si ferma,
// o dopo otto secondi di scorrimento senza una pausa.
export const moving = () => { const now = performance.now(); return now - last < 150 && now - since < 8000; };
export async function rest() { while (moving()) await nextFrame(); }
// Più scene si preparano insieme, ma in ogni fotogramma lavora una sola: le fette non si sommano mai.
let taken, steps = 0;
export const stepsDone = () => steps;   // pezzi di lavoro fatti finora: li racconta il filo dell'apertura
export async function turn() { for (;;) { const at = await nextFrame(); if (!moving() && (at === undefined || at !== taken)) { taken = at; steps++; return; } } }
// Da chiamare spesso mentre si costruisce: lascia passare un fotogramma quando la fetta è finita.
export function createPause(check) {
  let start = -1e9;
  return async () => { if (moving() || performance.now() - start > slot()) { await turn(); start = performance.now(); } check?.(); };
}

// Compila tutti i materiali di una scena, uno per volta. compileAsync di three li prepara tutti insieme e poi chiede
// di continuo se sono pronti: in Safari ogni domanda ferma la pagina finché la scheda grafica non ha smaltito la coda.
export async function compileCalm(r, scene, camera, { to = null, stage = scene, pause = createPause(), around = (f) => f(), wait = true } = {}) {
  const one = new Map(), ready = new Set();
  scene.traverse((o) => { if (o.material) one.set(`${o.material.uuid} ${!!o.isInstancedMesh}`, o); });
  for (const o of one.values()) {
    around(() => { const was = r.getRenderTarget(); r.setRenderTarget(to); r.compile(o, camera, stage)?.forEach((m) => ready.add(r.properties.get(m).currentProgram)); r.setRenderTarget(was); });
    await pause();
  }
  return wait ? settle(ready, pause) : ready;
}
export async function settle(programs, pause) {
  await new Promise((done) => { setTimeout(done, Math.min(400, 60 + programs.size * 10)); });   // chiedere subito vorrebbe dire aspettare
  for (const p of programs) {
    if (!p) continue;
    await rest(); for (let i = 0; i < 200 && !p.isReady(); i++) await new Promise((done) => { setTimeout(done, 120); });
    await pause(); p.getUniforms(); p.getAttributes();                          // altrimenti lo si paga al primo disegno, tutto insieme
  }
}
