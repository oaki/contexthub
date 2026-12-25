import { expect, test } from 'vitest';
import { blend, fadeAt, progressAt } from '../../src/scene/progress';

const c = [500, 1500, 2500];
test('follows the section in the middle of the screen', () => {
  expect(progressAt(c, 0)).toBe(0);
  expect(progressAt(c, 1000)).toBe(0.5);
  expect(progressAt(c, 9999)).toBe(2);
});
test('holds each pose, then blends', () => {
  expect(blend(1.1).t).toBe(0);
  expect(blend(1.9).t).toBe(1);
  expect(blend(4)).toEqual({ from: 3, to: 4, t: 1 });
});
test('fades after the last section', () => {
  expect(fadeAt(1000, 900, 800)).toBe(1);
  expect(fadeAt(1000, 1500, 800)).toBe(0);
});
