import { expect, test } from 'vitest';
import { beadY, readNumber, START, tapBead, type Digits } from '../../src/scene/abacus';

test('starts at 37', () => expect(readNumber(START)).toBe('37'));
test('taps change one rod', () => {
  expect(tapBead(START, 24)).toEqual([0, 0, 0, 3, 9]);
  expect(tapBead(START, 20)).toEqual([0, 0, 0, 3, 2]);
  expect(tapBead(START, 16)).toEqual([0, 0, 0, 0, 7]);
});
test('reads zero', () => expect(readNumber([0, 0, 0, 0, 0])).toBe('0'));
test('does not change its input', () => {
  const d: Digits = [0, 0, 0, 3, 7];
  tapBead(d, 24);
  expect(d).toEqual([0, 0, 0, 3, 7]);
});
test('ignores a bead that does not exist', () => {
  expect(tapBead(START, 25)).toEqual(START);
  expect(tapBead(START, -1)).toEqual(START);
});
test('a tapped bead moves', () => expect(beadY(tapBead(START, 24), 4, 4)).not.toBe(beadY(START, 4, 4)));
