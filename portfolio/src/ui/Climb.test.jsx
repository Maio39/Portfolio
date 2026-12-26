import { act, fireEvent, render, screen } from '@testing-library/react';
import i18n from '../i18n';
import { facts } from '../content/facts';
import { TRAIL_END, trail } from '../engine/trail';
import Climb from './chapters/Climb';

const spots = () => facts.tech.map((_, i) => ({ x: 100 + i, y: 50, alpha: i < 4 ? 1 : 0 }));
const show = (o = {}) => render(<section><Climb titleId="t" {...o} /></section>);
const place = () => act(() => trail.publish(spots()));
beforeEach(() => { i18n.changeLanguage('it'); act(() => trail.publish(null)); });
afterAll(() => trail.publish(null));

test('dieci tecnologie, ognuna un pulsante che dice dove è stata usata', () => {
  show(); place(); const all = screen.getAllByRole('button'); expect(all).toHaveLength(10);
  facts.tech.forEach(({ name, used }, i) => { expect(all[i].textContent).toContain(name); used.forEach((u) => expect(all[i].textContent).toContain(i18n.t(`usedIn.${u}`))); });
});
test('nessuna percentuale o livello', () => { const { container } = show(); expect(container.textContent).not.toMatch(/%|livello|esperto/i); place(); expect(container.textContent).not.toMatch(/%|livello|esperto/i); expect(container.querySelector('progress, meter')).toBeNull(); });
test('senza sport confermati non se ne nomina nessuno', () => {
  expect(facts.sports).toEqual([]); const { container } = show(); place();
  ['it', 'en'].forEach((l) => { act(() => { i18n.changeLanguage(l); }); expect(container.textContent).not.toMatch(/sport|corsa|running|calcio|football|soccer|palestra|gym|nuoto|swim|bici|cycling|arrampicata|trekking|hiking|tennis|sci\b/i); });
});
test('senza scena 3D, e in "In breve", resta un elenco leggibile senza pulsanti', () => {
  const { container, unmount } = show(); expect(screen.queryByRole('button')).toBeNull(); expect(container.querySelectorAll('dt')).toHaveLength(10); unmount();
  show({ brief: true }); place(); expect(screen.queryByRole('button')).toBeNull();
});
test('i nomi seguono i sassi; quelli lontani non si toccano', () => {
  show(); place(); const [a, , , , e] = screen.getAllByRole('button'); expect(a.style.transform).toContain('100px'); expect(a.hasAttribute('data-on')).toBe(true); expect(e.hasAttribute('data-on')).toBe(false);
});
test('scorrendo si legge il sasso che si ha davanti', () => {
  show(); place(); const s = document.querySelector('section');
  [0, 4, 9].forEach((i) => { s.getBoundingClientRect = () => ({ top: window.innerHeight / 2 - 5000 * ((i + 0.5) / 10) * TRAIL_END, height: 5000 }); act(() => { fireEvent.scroll(window); }); expect(screen.getAllByRole('button').findIndex((b) => b.getAttribute('aria-current') === 'true')).toBe(i); });
});
test('toccare un nome sceglie quel sasso', () => { show(); place(); const seen = []; const off = trail.onPick((i) => seen.push(i)); fireEvent.click(screen.getAllByRole('button')[3]); off(); expect(seen).toEqual([3]); });
test('con la tastiera ci si arriva davanti; col mouse decide il clic', () => {
  const { container } = render(<div className="live"><section><Climb titleId="t" /></section></div>); place(); container.querySelector('section').getBoundingClientRect = () => ({ top: 0, height: 5000 });
  const to = vi.spyOn(window, 'scrollTo').mockImplementation(() => {}), b = screen.getAllByRole('button'); fireEvent.focus(b[7]); expect(to).toHaveBeenCalledTimes(1); expect(to.mock.calls[0][0].top).toBeCloseTo((5000 * TRAIL_END * 7.5) / 10 - window.innerHeight / 2, 0);
  fireEvent.pointerDown(b[5]); fireEvent.focus(b[5]); expect(to).toHaveBeenCalledTimes(1); fireEvent.click(b[5]); expect(to).toHaveBeenCalledTimes(2); expect(to.mock.calls[1][0].behavior).toBe('smooth'); to.mockRestore();
});
