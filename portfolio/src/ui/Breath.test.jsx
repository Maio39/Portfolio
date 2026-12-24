import { act, fireEvent, render, screen } from '@testing-library/react';
import i18n from '../i18n';
import Breath from './Breath';

let now;
beforeAll(() => i18n.changeLanguage('it'));
beforeEach(() => { vi.useFakeTimers(); now = vi.fn(); });
afterEach(() => vi.useRealTimers());
const last = () => now.mock.calls.at(-1)?.[0] ?? 0, wait = (ms) => act(() => { vi.advanceTimersByTime(ms); });
const show = () => { render(<Breath onChange={now} />); return screen.getByRole('button'); };

test('quattro secondi per inspirare, cinque per espirare', () => {
  const b = show(); fireEvent.pointerDown(b, { clientY: 100 }); wait(2000); expect(last()).toBeCloseTo(0.5, 1); expect(b.textContent).toContain('Inspira');
  wait(2100); expect(last()).toBe(1); expect(b.textContent).toContain('Lascia andare');
  fireEvent.pointerUp(b); wait(2500); expect(last()).toBeCloseTo(0.5, 1); expect(b.textContent).toContain('Espira');
  wait(2600); expect(last()).toBe(0); expect(b.textContent).toContain('Tieni premuto'); expect(b.textContent).toContain('1 respiro');
});
test.each([' ', 'Enter'])('funziona anche da tastiera: "%s"', (key) => {
  const b = show(); expect(fireEvent.keyDown(b, { key })).toBe(false); wait(1000); fireEvent.keyDown(b, { key, repeat: true }); wait(3100); expect(last()).toBe(1);
  fireEvent.keyUp(b, { key }); wait(5100); expect(last()).toBe(0);
});
test('gli altri tasti non fanno nulla', () => { const b = show(); expect(fireEvent.keyDown(b, { key: 'Tab' })).toBe(true); wait(1000); expect(last()).toBe(0); });
test.each([['perdere il fuoco', (b) => fireEvent.blur(b)], ['il browser che prende il gesto', (b) => fireEvent.pointerCancel(b)], ['cambiare scheda', () => fireEvent(document, new Event('visibilitychange'))]])('%s rilascia', (_, stop) => {
  const b = show(); fireEvent.pointerDown(b, { clientY: 100 }); wait(2000); stop(b); wait(500); expect(last()).toBeLessThan(0.45);
});
test('trascinare in verticale annulla il respiro e lascia scorrere', () => {
  const b = show(); fireEvent.pointerDown(b, { clientY: 100 }); wait(1000); fireEvent.pointerMove(b, { clientY: 110 }); wait(1000); expect(last()).toBeCloseTo(0.5, 1);
  fireEvent.pointerMove(b, { clientY: 113 }); wait(500); expect(last()).toBeLessThan(0.45); expect(b.className).toBe('breath');
});
test('uscendo dalla pagina il respiro torna a zero', () => { const { unmount } = render(<Breath onChange={now} />); fireEvent.pointerDown(screen.getByRole('button')); wait(1000); unmount(); expect(last()).toBe(0); });
