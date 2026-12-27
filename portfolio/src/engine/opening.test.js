import { opening } from './opening';

beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = '<main><section id="alba"></section><section id="bosco"></section></main><nav class="rail"></nav>'; window.scrollY = 0; });
afterEach(() => { opening.end(); vi.useRealTimers(); });
const locked = () => [document.documentElement.classList.contains('opening'), document.getElementById('bosco').hasAttribute('inert'), document.getElementById('alba').hasAttribute('inert')];

test('durante l’apertura la pagina è ferma e il resto non si raggiunge da tastiera; alla fine si sblocca tutto', () => {
  opening.begin(); expect(locked()).toEqual([true, true, false]);
  opening.progress(0.5); opening.progress(0.3); expect(opening.get().done).toBe(0.5); expect(opening.get().on).toBe(true);
  opening.progress(1); expect(opening.get().on).toBe(false); expect(locked()).toEqual([false, false, false]);
});
test('se è lenta dopo dieci secondi si può entrare, e dopo trenta si entra comunque', () => {
  opening.begin(); vi.advanceTimersByTime(9900); expect(opening.get().late).toBe(false); vi.advanceTimersByTime(200); expect(opening.get()).toMatchObject({ on: true, late: true });
  vi.advanceTimersByTime(20000); expect(locked()).toEqual([false, false, false]);
});
test('chi va altrove con un collegamento non resta bloccato', () => {
  opening.begin(); window.scrollY = 900; window.dispatchEvent(new Event('scroll')); expect(opening.get().on).toBe(false);
});
