import { fireEvent, render } from '@testing-library/react';
import { useKeepPlace } from './useKeepPlace';

const stages = [{ id: 'a', scene: 'x', span: [0, 1] }, { id: 'b', scene: 'y', span: [0, 1] }];
function Page() { useKeepPlace(stages); return <main><section id="a" /><section id="b" /></main>; }
let unit;
beforeEach(() => { unit = 800; window.innerHeight = 800; window.scrollY = 0;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () { return { top: (this.id === 'b' ? 4 * unit : 0) - window.scrollY, height: 4 * unit }; });
});
afterEach(() => { vi.restoreAllMocks(); window.scrollY = 0; });
const move = (y) => { window.scrollY = y; fireEvent.scroll(window); };

test('anche una piccola variazione d’altezza lascia nello stesso punto', () => {
  const scroll = vi.spyOn(window, 'scrollTo'); render(<Page />); move(2800);
  unit = 740; window.innerHeight = 740; fireEvent(window, new Event('resize'));
  expect(scroll).toHaveBeenCalledWith({ top: 2800 * 740 / 800, behavior: 'instant' });
});
test('la barra del telefono che compare non sposta la pagina', () => {
  const scroll = vi.spyOn(window, 'scrollTo'); render(<Page />); move(2800);
  window.innerHeight = 740; fireEvent(window, new Event('resize'));
  expect(scroll).not.toHaveBeenCalled();
});
