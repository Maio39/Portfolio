// I calcoli lunghi delle forme, in un processo a parte: nella pagina ruberebbero fotogrammi per un secondo e più.
import * as THREE from 'three';
import { createHelper } from '../look/helper';
import * as forest from './forest/ground';
import { terrain } from './ridge/land';

const TASKS = { ...forest, terrain }, ask = createHelper(() => new Worker(new URL('./shapes.worker.js', import.meta.url), { type: 'module' }));
// dove il processo a parte non c'è si calcola qui, a fette
export async function shape(task, args, pause) { const r = await ask({ task, args }); await pause(); return r.out ?? TASKS[task](args, pause); }
// { nome: numeri, index } in una forma da disegnare
export function solid({ index, ...data }) {
  const g = new THREE.BufferGeometry(); Object.entries(data).forEach(([k, a]) => g.setAttribute(k, new THREE.BufferAttribute(a, 3)));
  if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}
