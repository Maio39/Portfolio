import { act, fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '../i18n';
import App from './App';

let tops;
const open = (url) => { window.history.replaceState(null, '', url); return render(<App />); };
const place = (id) => { // finge che la tappa id sia in cima allo schermo
  const ids = [...document.querySelectorAll('main > section')].map((s) => s.id), k = ids.indexOf(id);
  tops = Object.fromEntries(ids.map((x, i) => [x, (i - k) * 1000]));
};
beforeEach(async () => {
  await i18n.changeLanguage('it'); tops = {};
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () { return { top: tops[this.id] ?? 0, height: 1000 }; });
  vi.stubGlobal('requestAnimationFrame', (f) => { f(0); return 1; });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const menu = () => screen.getByRole('navigation', { name: 'Menu principale' });

test('il menu ha tutte le voci', () => {
  open('/');
  expect(within(menu()).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Chi sono', '#alba'], ['Esperienza', '#sentiero'], ['Progetti', '#progetti'], ['Contatti', '#contatti'], ['In breve', '/?breve']]);
  expect(within(screen.getByRole('group', { name: 'Lingua' })).getAllByRole('button').map((b) => b.textContent)).toEqual(['IT', 'EN']);
});
test('un clic porta alla tappa e aggiorna l’indirizzo; Indietro riporta alla precedente', () => {
  open('/#alba'); place('alba');
  const scroll = vi.spyOn(window, 'scrollTo');
  fireEvent.click(within(menu()).getByRole('link', { name: 'Progetti' }));
  expect(window.location.hash).toBe('#progetti');
  expect(scroll).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: 'instant' }));
  expect(document.activeElement.id).toBe('progetti');
  place('progetti'); scroll.mockClear();
  window.history.replaceState(null, '', '#alba'); fireEvent.popState(window);
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: -4000 }));
});
test('scorrendo cambia la tappa segnata, senza riempire la cronologia', () => {
  open('/'); const n = window.history.length;
  place('sentiero'); fireEvent.scroll(window);
  expect(window.location.hash).toBe('#sentiero');
  expect(window.history.length).toBe(n);
  expect(within(menu()).getByRole('link', { name: 'Esperienza' }).getAttribute('aria-current')).toBe('location');
});
test('aprire un link diretto porta subito alla tappa', () => {
  const scroll = vi.spyOn(window, 'scrollTo'); tops = { progetti: 4000 };
  open('/#progetti');
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 4000, behavior: 'instant' }));
});
test('un indirizzo sconosciuto non rompe la pagina', () => { open('/#nonesiste%'); expect(screen.getByRole('heading', { level: 1 })).toBeTruthy(); });
test('cambiare lingua mantiene la tappa', async () => {
  open('/'); place('progetti'); fireEvent.scroll(window);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'EN' })); });
  expect(window.location.hash).toBe('#progetti');
  expect(screen.getByRole('heading', { name: 'My projects' })).toBeTruthy();
  expect(document.documentElement.lang).toBe('en');
  expect(document.title).toBe('Marco Maier, full-stack developer');
});
test('il menu del telefono si chiude con Esc e restituisce il fuoco', () => {
  open('/');
  const b = screen.getByRole('button', { name: 'Menu' }); fireEvent.click(b);
  expect(b.getAttribute('aria-expanded')).toBe('true');
  expect(document.getElementById('contenuto').hasAttribute('inert')).toBe(true);
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(b.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(b);
  expect(document.getElementById('contenuto').hasAttribute('inert')).toBe(false);
});
test('il filo laterale ha una voce con nome per ogni tappa visibile', () => {
  open('/');
  expect(within(screen.getByRole('navigation', { name: 'Tappe del viaggio' })).getAllByRole('link').map((a) => a.textContent)).toEqual(['Alba', 'Bosco', 'Sentiero', 'Salita', 'Isole', 'Meditazione', 'Notte']);
});
test('"Inizia il viaggio" porta alla prima tappa disponibile dopo l’alba', () => { open('/'); expect(screen.getByRole('link', { name: 'Inizia il viaggio' }).getAttribute('href')).toBe('#bosco'); });
test('in breve il menu porta indietro al viaggio e il filo laterale non c’è', () => {
  open('/?breve');
  expect(within(menu()).getByRole('link', { name: 'Torna al viaggio' }).getAttribute('href')).toBe('/');
  expect(screen.queryByRole('navigation', { name: 'Tappe del viaggio' })).toBeNull();
});
