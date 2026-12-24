// Ciò che una scena non può definire da sola: percorso, distanza, rosso del filo, carta, rumore, pellicola.
const RULES = [/CatmullRomCurve3/, /Math\.(pow|sqrt)\(\s*[\w.]+ \/ d/, /#b3120e/i, /#f4efe2/i, /fract\(\s*sin\(\s*dot/, /vec3 (tone|film|sky|done)\s*\(/];
export const ownLook = (source) => RULES.filter((r) => r.test(source)).map(String);
