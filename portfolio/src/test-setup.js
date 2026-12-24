import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

window.scrollTo = () => {};
window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
Element.prototype.scrollIntoView ??= () => {};
afterEach(cleanup);
// le prove della pagina non accendono il 3D
vi.mock('./scenes', () => ({ SCENES: {} }));
