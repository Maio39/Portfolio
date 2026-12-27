import { act, fireEvent, render, screen, within } from '@testing-library/react';
import i18n from '../i18n';
import { facts } from '../content/facts';
import { focus } from '../engine/focus';
import { STAMPS } from '../scenes/lake/stamps';
import Contacts from './chapters/Contacts';

const saved = { ...facts.links }, open = (props) => render(<section><Contacts titleId="t" {...props} /></section>);
const clipboard = (writeText) => Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
beforeEach(() => { i18n.changeLanguage('it'); focus.set(null); });
afterEach(() => { Object.assign(facts.links, saved); delete navigator.clipboard; });

test('tre certificazioni, ognuna col suo link di verifica in una nuova scheda', () => {
  open(); const links = screen.getAllByRole('link', { name: /^Verifica/ }); expect(links.map((a) => a.href)).toEqual(facts.certs.map((c) => c.url));
  links.forEach((a) => { expect(a.target).toBe('_blank'); expect(a.rel).toContain('noopener'); });
});
test('ogni certificazione ha il suo timbro sul passaporto', () => expect(STAMPS.map((s) => s.id).sort()).toEqual(facts.certs.map((c) => c.id).sort()));
test('compaiono solo i contatti presenti', () => {
  Object.assign(facts.links, { email: null, linkedin: null, github: 'https://github.com/prova' }); const { unmount } = open();
  expect(screen.getByRole('link', { name: 'GitHub' })).toBeTruthy(); expect(screen.queryByRole('link', { name: /email|LinkedIn/i })).toBeNull(); expect(screen.queryByRole('button', { name: 'Copia indirizzo' })).toBeNull(); unmount();
  Object.assign(facts.links, { email: 'prova@example.com', linkedin: 'https://linkedin.com/in/prova' }); open();
  expect(screen.getByRole('link', { name: 'Scrivimi un’email' }).href).toBe('mailto:prova@example.com'); expect(screen.getByRole('link', { name: 'LinkedIn' })).toBeTruthy();
});
test('"Copia indirizzo" copia e lo conferma a schermo e a voce', async () => {
  const write = vi.fn(async () => {}); clipboard(write); facts.links.email = 'prova@example.com'; open(); expect(screen.getByRole('status').textContent).toBe('');
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copia indirizzo' }))); expect(write).toHaveBeenCalledWith('prova@example.com'); expect(screen.getByRole('status').textContent).toBe('Indirizzo copiato');
});
test('se la copia è negata l’indirizzo resta selezionato', async () => {
  clipboard(async () => { throw new Error('negato'); }); facts.links.email = 'prova@example.com'; open();
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Copia indirizzo' }))); expect(window.getSelection().toString()).toBe('prova@example.com'); expect(screen.getByRole('status').textContent).toMatch(/selezionato/);
});
test('"Vedi il timbro" avvicina un timbro per volta, Esc allontana', () => {
  open(); const [a, b] = screen.getAllByRole('button', { name: /Vedi il timbro/ }); fireEvent.click(a); expect(focus.value).toBe('cyberops'); expect(a.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(b); expect(focus.value).toBe('deep'); expect(a.getAttribute('aria-pressed')).toBe('false'); fireEvent.keyDown(window, { key: 'Escape' }); expect(focus.value).toBeNull();
});
test('"Torna all’alba" riporta all’inizio; in "In breve" non serve', () => {
  const { unmount } = open(); expect(screen.getByRole('link', { name: 'Torna all’alba' }).getAttribute('href')).toBe('#alba'); unmount();
  const { container } = open({ brief: true }); expect(within(container).queryByRole('link', { name: 'Torna all’alba' })).toBeNull(); expect(within(container).getAllByRole('button').map((b) => b.textContent)).toEqual(['Copia indirizzo', 'Crediti']);
});
