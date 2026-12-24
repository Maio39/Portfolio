import { act, render, screen } from '@testing-library/react';
import { useStage } from './useStage';

const Probe = () => <><main><section id="alba" /><section id="contatti" /></main><p>{useStage('alba', false)}</p></>;
test('arrivando da un link diretto la tappa è subito giusta, anche senza scorrere', async () => {
  const top = { alba: -5000, contatti: 0 };
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() { return { top: top[this.id] ?? 0 }; });
  render(<Probe />); await act(() => new Promise((r) => { setTimeout(r, 40); })); expect(screen.getByText('contatti')).toBeTruthy(); vi.restoreAllMocks();
});
