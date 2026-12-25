import { expect, test } from 'vitest';
import { shouldLoad3d } from '../../src/scene/boot';

test('loads 3D only with WebGL and without data saving', () => {
  expect(shouldLoad3d({ webgl: true, saveData: false })).toBe(true);
  expect(shouldLoad3d({ webgl: true, saveData: true })).toBe(false);
  expect(shouldLoad3d({ webgl: false, saveData: false })).toBe(false);
  expect(shouldLoad3d({ webgl: false, saveData: true })).toBe(false);
});
