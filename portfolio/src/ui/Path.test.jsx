import { act, fireEvent, render, screen } from '@testing-library/react';
import '../i18n';
import { MAX_PEBBLES, cairns } from '../engine/cairns';
import Path from './chapters/Path';

const cards = () => screen.getAllByRole('article');
const at = (k) => { const s = document.querySelector('section'); s.getBoundingClientRect = () => ({ top: window.innerHeight / 2 - 3000 * k, height: 3000 }); act(() => { fireEvent.scroll(window); }); };
const show = (o = {}) => render(<section><Path titleId="t" {...o} /></section>);
beforeEach(() => cairns.clear());

test('tre tappe, dalla più recente', () => { show(); expect(cards().map((c) => c.textContent.match(/20\d\d/)[0])).toEqual(['2023', '2022', '2021']); });
test('"Formazione" compare sui due corsi e non sul lavoro', () => { show(); const has = cards().map((c) => /Formazione|Training/.test(c.querySelector('.when').textContent)); expect(has).toEqual([false, true, true]); });
test('si legge la tappa della pila che si ha davanti', () => { show(); [0, 1, 2].forEach((i) => { at((i + 0.5) / 3); expect(cards().map((c) => c.hasAttribute('data-turn'))).toEqual([0, 1, 2].map((k) => k === i)); }); });
test('il pulsante posa un sasso alla volta su quella pila e poi si ferma', () => {
  show(); const b = () => screen.getAllByRole('button')[1]; for (let i = 0; i < MAX_PEBBLES + 2; i++) fireEvent.click(b());
  expect(cairns.value).toEqual([0, MAX_PEBBLES, 0]); expect(b().getAttribute('aria-disabled')).toBe('true'); expect(screen.getAllByRole('status')[1].textContent).toMatch(/3/);
});
test('in "In breve" ci sono i testi, senza pulsanti', () => { show({ brief: true }); expect(cards()).toHaveLength(3); expect(screen.queryByRole('button')).toBeNull(); });
