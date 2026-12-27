import { act, render, screen } from '@testing-library/react';
import '../i18n';
import i18n from 'i18next';
import { opening } from '../engine/opening';
import Dawn from './chapters/Dawn';

beforeEach(() => i18n.changeLanguage('it'));
afterEach(() => act(() => opening.end()));
const show = (brief) => render(<Dawn titleId="t" nextId="bosco" brief={brief} openMode={() => {}} />);

test('l’apertura dice che sta caricando e a che punto è, e racconta qualcosa', () => {
  show(false); act(() => { opening.begin(); opening.progress(0.42); });
  expect(screen.getByRole('status').textContent).toBe('Carico il viaggio');
  expect(screen.getByText('42%').getAttribute('aria-hidden')).toBe('true');   // cambia di continuo: non si annuncia
  expect(screen.getAllByRole('listitem')).toHaveLength(4);
  act(() => opening.end()); expect(screen.queryByText(/%$/)).toBeNull();
});
test('nella versione breve non c’è niente dell’apertura', () => { show(true); expect(screen.queryByRole('list')).toBeNull(); });
