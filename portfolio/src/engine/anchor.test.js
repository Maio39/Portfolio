import { goTo, mustJump, pickStage } from './anchor';

const at = (...tops) => tops.map((top, i) => ({ id: 'abcd'[i], top }));
test('la tappa corrente è l’ultima che ha superato la linea di lettura', () => {
  expect(pickStage(at(0, 800, 1600), 300)).toBe('a');
  expect(pickStage(at(-900, -100, 700), 300)).toBe('b');
  expect(pickStage(at(-1700, -900, 299), 300)).toBe('c');
  expect(pickStage(at(500, 900), 300)).toBe('a');
});
test('i salti oltre due tappe non scorrono attraverso tutto il viaggio', () => {
  const ids = ['a', 'b', 'c', 'd'];
  expect(mustJump(ids, 'a', 'c')).toBe(false);
  expect(mustJump(ids, 'a', 'd')).toBe(true);
  expect(mustJump(ids, 'd', 'a')).toBe(true);
});
test('la tappa si ferma sotto la barra quando la pagina lo richiede', () => {
  document.body.innerHTML = '<main><section id="a"></section><section id="b" style="scroll-margin-top: 80px"></section></main>';
  document.getElementById('b').getBoundingClientRect = () => ({ top: 500 });
  const scroll = vi.spyOn(window, 'scrollTo');
  goTo('b', { smooth: false });
  expect(scroll).toHaveBeenCalledWith({ top: 420, behavior: 'instant' });
});
