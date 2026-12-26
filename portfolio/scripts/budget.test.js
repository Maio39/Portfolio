import { verdict } from './budget-limits.mjs';
test('il peso passa fino al limite e non oltre', () => {
  expect(verdict('telefono', { first: 2e6, all: 15.1e6 }).map((v) => v.ok)).toEqual([true, false]);
  expect(verdict('computer', { first: 3.1e6, all: 30e6 }).map((v) => v.ok)).toEqual([false, true]);
});
