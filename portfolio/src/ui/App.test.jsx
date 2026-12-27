import { fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '../i18n';
import App from './App';

const open = (url) => { window.history.replaceState(null, '', url); return render(<App />); };
beforeEach(() => i18n.changeLanguage('it'));

test('il viaggio mostra le tappe visibili in ordine, con un solo titolo principale', () => {
  const { container } = open('/');
  expect([...container.querySelectorAll('main > section')].map((s) => s.id)).toEqual(['alba', 'bosco', 'sentiero', 'salita', 'progetti', 'meditazione', 'contatti']);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
});
test('"In breve" contiene tutto ciò che serve e nessuna scena', () => {
  const { container } = open('/?breve');
  ['Cloudhero', 'Lollo Aperipizza', 'CyberOps Associate'].forEach((n) => expect(screen.getByRole('heading', { name: n })).toBeTruthy());
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(container.querySelector('canvas')).toBeNull();
  expect([...container.querySelectorAll('main > section')].map((s) => s.id)).toEqual(['alba', 'sentiero', 'salita', 'progetti', 'contatti']);
});
test('Lollo si può visitare, Casa del Pane è segnata come chiusa', () => {
  open('/');
  const lollo = screen.getByRole('link', { name: /Visita il sito.*Lollo Aperipizza/ });
  expect(lollo.href).toBe('https://lolloaperipizza.it/');
  expect(lollo.rel).toContain('noopener');
  const casa = screen.getByRole('heading', { name: 'Casa del Pane' }).closest('article');
  expect(within(casa).getByText('Attività chiusa')).toBeTruthy();
  expect(within(casa).queryByRole('link')).toBeNull();
});
test('i corsi sono indicati come formazione', () => {
  open('/');
  expect(within(screen.getByRole('heading', { name: 'Microsoft Cloud Developer Academy' }).closest('article')).getByText(/Formazione/)).toBeTruthy();
});
test('"Vai al sodo" apre la versione breve e il tasto Indietro torna al viaggio', () => {
  const { container } = open('/');
  fireEvent.click(screen.getByRole('link', { name: 'Vai al sodo' }));
  expect(window.location.search).toBe('?breve');
  expect(container.querySelector('#meditazione')).toBeNull();
  window.history.replaceState(null, '', '/');
  fireEvent.popState(window);
  expect(container.querySelector('#meditazione')).toBeTruthy();
});
test('i contatti portano a email, LinkedIn e GitHub', () => {
  open('/');
  const s = document.getElementById('contatti');
  expect(within(s).getByRole('link', { name: 'GitHub' }).href).toBe('https://github.com/Maio39');
  expect(within(s).getByRole('link', { name: 'LinkedIn' }).href).toBe('https://www.linkedin.com/in/marco-maier-987254249');
  expect(within(s).getByRole('link', { name: 'Scrivimi un’email' }).href).toBe('mailto:marco.maier@outlook.it');
});
test('in breve si presenta senza parlare del viaggio, ed Esperienza resta sotto la barra', () => {
  open('/?breve');
  expect(screen.queryByText(/giorno in viaggio/)).toBeNull();
  expect(screen.getByText(/dal database all’interfaccia/)).toBeTruthy();
});
test('senza scheda grafica adatta si parte da "In breve", e il viaggio resta raggiungibile', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); window.history.replaceState(null, '', '/');
  render(<App scenes={{ dawn: {} }} />);
  expect(document.querySelector('main').className).toBe('brief');
  fireEvent.click(screen.getByRole('link', { name: 'Torna al viaggio' }));
  expect(document.querySelectorAll('main > section')).toHaveLength(7); expect(document.querySelector('canvas')).toBeNull();
  vi.restoreAllMocks();
});
