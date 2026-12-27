import { fireEvent, render, screen } from '@testing-library/react';
import i18n from '../i18n';
import { CREDITS } from '../content/credits';
import Credits from './Credits';

test('i crediti si aprono e nominano autore, licenza e modifiche di ogni animale', () => {
  i18n.changeLanguage('it'); const open = vi.fn(); HTMLDialogElement.prototype.showModal = open; render(<Credits />);
  fireEvent.click(screen.getByRole('button', { name: 'Crediti' })); expect(open).toHaveBeenCalled();
  const text = document.querySelector('dialog').textContent;
  ['WildMesh 3D', 'igor-lir', 'Nestaeric', 'Oregon State University', 'CC BY 4.0', 'modificati', 'Poly Haven', 'Pexels'].forEach((w) => expect(text).toContain(w));
  CREDITS.animals.forEach((c) => expect(document.querySelector(`dialog a[href="${c.url}"]`)).toBeTruthy());
});
