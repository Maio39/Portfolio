import { act, fireEvent, render, screen } from '@testing-library/react';
import i18n from '../i18n';
import Forest from './chapters/Forest';

const parts = () => screen.getAllByRole('article');
const at = (k) => { const s = document.querySelector('section'); s.getBoundingClientRect = () => ({ top: window.innerHeight / 2 - 7000 * k, height: 7000 }); act(() => { fireEvent.scroll(window); }); };
beforeEach(() => i18n.changeLanguage('it'));

test('camminando nel bosco il testo cambia, uno alla volta', () => {
  render(<section><Forest titleId="t" /></section>); expect(parts()).toHaveLength(4);
  [0, 1, 2, 3].forEach((i) => { at((i + 0.5) / 4); expect(parts().map((p) => p.hasAttribute('data-turn'))).toEqual([0, 1, 2, 3].map((k) => k === i)); });
});
test('il titolo della tappa è il primo, gli altri vengono sotto', () => {
  render(<section><Forest titleId="t" /></section>); expect(screen.getByRole('heading', { level: 2 }).id).toBe('t'); expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
});
