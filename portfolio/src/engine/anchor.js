// Dove siamo nel viaggio, e come arrivare a una tappa.
const sections = () => [...document.querySelectorAll('main > section')];

export const pickStage = (list, line) => list.reduce((id, s) => (s.top <= line ? s.id : id), list[0]?.id);
export const currentStage = () => pickStage(sections().map((s) => ({ id: s.id, top: s.getBoundingClientRect().top })), window.innerHeight * 0.5);
export const mustJump = (ids, from, to) => Math.abs(ids.indexOf(from) - ids.indexOf(to)) > 2;

export function hashId() {
  const id = window.location.hash.slice(1);
  return sections().some((s) => s.id === id) ? id : null;
}

export function goTo(id, { smooth = true } = {}) {
  const target = sections().find((s) => s.id === id);
  if (!target) return false;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = smooth && !calm && !mustJump(sections().map((s) => s.id), currentStage(), id);
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top - margin, behavior: animate ? 'smooth' : 'instant' });
  return true;
}
