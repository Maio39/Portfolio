import { act, fireEvent, render, screen, within } from '@testing-library/react';
import '../i18n';
import { focus } from '../engine/focus';
import Projects from './chapters/Projects';

const card = (name) => within(screen.getByRole('heading', { name }).closest('article'));
beforeEach(() => { focus.set(null); render(<section><Projects titleId="t" /></section>); });

test('"Visita il sito" si apre in una nuova scheda, senza dare accesso alla pagina di partenza', () => {
  const link = card('Lollo Aperipizza').getByRole('link'); expect(link.href).toBe('https://lolloaperipizza.it/'); expect(link.target).toBe('_blank'); expect(link.rel).toContain('noopener');
});
test('Casa del Pane è chiusa e non ha collegamenti', () => {
  expect(card('Casa del Pane').queryByRole('link')).toBeNull(); expect(card('Casa del Pane').getByText(/Attività chiusa|Business closed|closed/i)).toBeTruthy();
});
test('i pulsanti sono veri pulsanti, raggiungibili da tastiera, e avvicinano una stampa per volta', () => {
  const [a, b] = screen.getAllByRole('button'); [a, b].forEach((x) => { expect(x.tagName).toBe('BUTTON'); expect(x.tabIndex).toBe(0); });
  fireEvent.click(a); expect(focus.value).toBe(0); expect(a.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(b); expect(focus.value).toBe(1); expect(a.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(b); expect(focus.value).toBeNull();
});
test('il tocco sulla scena aggiorna il pulsante, Esc allontana', () => {
  act(() => focus.set(1)); expect(screen.getAllByRole('button')[1].getAttribute('aria-pressed')).toBe('true');
  fireEvent.keyDown(window, { key: 'Escape' }); expect(focus.value).toBeNull();
});
test('le schermate hanno sempre una descrizione', () => { screen.getAllByRole('img').forEach((i) => expect(i.alt.length).toBeGreaterThan(5)); });
