import { expect, test } from 'vitest';
import { START, tapBead } from '../../src/scene/abacus';
import { beadPose, COL, RIG } from '../../src/scene/poses';

const all = (pose: 0 | 1 | 2 | 3 | 4) => Array.from({ length: 25 }, (_, i) => beadPose(pose, i, START));
const shown = (pose: 0 | 1 | 2 | 3 | 4) => all(pose).filter((b) => b.s > 0);

test('the sum shows 3 + 7 and a row of ten', () => {
  expect(shown(2)).toHaveLength(20);
  expect(shown(2).filter((b) => b.c === COL.coral)).toHaveLength(6);
  expect(shown(2).filter((b) => b.c === COL.cobalt)).toHaveLength(14);
});
test('the memory pose hides the beads', () => expect(shown(3)).toHaveLength(0));
test('the pinball pose keeps six bumpers', () => expect(shown(4)).toHaveLength(6));
test('the abacus pose follows the number', () =>
  expect(beadPose(0, 24, START).y).not.toBe(beadPose(0, 24, tapBead(START, 24)).y));
test('one rig setting for each pose', () => expect(RIG).toHaveLength(5));
