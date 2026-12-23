import { expect, it } from 'vitest';
import { fireHeld, moveSelection, numberedSelection } from './controls';

it('fires with any supported key or primary pointer, and releases otherwise', () => {
  for (let key = 0; key < 4; key++) expect(fireHeld([0, 1, 2, 3].map(i => i === key), [])).toBe(true);
  expect(fireHeld([], [{ isDown: true, primaryDown: true }])).toBe(true);
  expect(fireHeld([false], [{ isDown: true, primaryDown: false }])).toBe(false);
  expect(fireHeld([], [{ isDown: false, primaryDown: true }])).toBe(false);
});
it('moves through cards and pages, wraps, and handles an empty library', () => {
  expect(moveSelection(0, 8, 'ArrowLeft')).toBe(7);
  expect(moveSelection(5, 8, 'ArrowRight')).toBe(6);
  expect(moveSelection(1, 8, 'ArrowDown')).toBe(4);
  expect(moveSelection(1, 8, 'ArrowUp')).toBe(6);
  expect(moveSelection(-1, 0, 'ArrowRight')).toBe(-1);
  expect(numberedSelection('2', 6, 8)).toBe(7);
  expect(numberedSelection('6', 6, 8)).toBeNull();
  expect(numberedSelection('S', 0, 8)).toBeNull();
});
