// Where each of the 25 beads is in each of the five poses. No Three.js here.
import { beadY, type Digits } from './abacus';

export const COL = { cobalt: 0x2b59ff, sun: 0xffc83d, coral: 0xff5a4e, mint: 0x1fbf8f, ink: 0x16233b, wood: 0xd8a867, white: 0xffffff };

export type Pose = 0 | 1 | 2 | 3 | 4;
export type BeadPose = { x: number; y: number; z: number; rx: number; s: number; c: number };

/** Tilt of the pinball table. */
export const TILT = 1.02;

/** [turn y, turn x, size, shadow] of the whole object in each pose. */
export const RIG: readonly [ry: number, rx: number, scale: number, shadow: number][] = [
  [-0.22, 0.04, 1.0, 1], [-0.62, 0.2, 1.1, 1], [0, 0, 0.94, 0.55], [0.16, -0.04, 1.0, 0.75], [0, 0, 0.98, 0.35],
];

export const cardPosition = (i: number) => ({ x: ((i % 4) - 1.5) * 1.45, y: i < 4 ? 0.95 : -0.95 });

const SUM_A = [[-2.6, 1.5], [-1.7, 1.5], [-2.15, 0.6]];
const SUM_B = [[0.6, 1.5], [1.5, 1.5], [2.4, 1.5], [3.3, 1.5], [1.05, 0.6], [1.95, 0.6], [2.85, 0.6]];

/** Six bumpers on the outer ring, turned with the table around the x axis. */
const BUMPERS = [0, 1, 2, 3, 4, 5].map((i) => {
  const a = Math.PI * (0.15 + i * 0.14) + Math.PI;
  const x = Math.cos(a) * 2.75;
  const y = 0.2;
  const z = Math.sin(a) * 2.75;
  return { x, y: y * Math.cos(TILT) - z * Math.sin(TILT), z: y * Math.sin(TILT) + z * Math.cos(TILT) };
});

export function beadPose(pose: Pose, bead: number, d: Digits): BeadPose {
  const rod = Math.floor(bead / 5);
  const k = bead % 5;
  if (pose <= 1) return { x: rod - 2, y: beadY(d, rod, k), z: 0, rx: 0, s: 1, c: k === 0 ? COL.sun : COL.cobalt };
  if (pose === 2) {
    const rx = Math.PI / 2;
    if (bead < 3) return { x: SUM_A[bead][0], y: SUM_A[bead][1], z: 0, rx, s: 0.95, c: COL.coral };
    if (bead < 10) return { x: SUM_B[bead - 3][0], y: SUM_B[bead - 3][1], z: 0, rx, s: 0.95, c: COL.cobalt };
    if (bead < 20) return { x: -3.24 + (bead - 10) * 0.72, y: -1.5, z: 0, rx, s: 0.78, c: bead - 10 < 3 ? COL.coral : COL.cobalt };
    return { x: 0, y: 0.2, z: -1.5, rx, s: 0, c: COL.cobalt };
  }
  if (pose === 3) return { ...cardPosition(bead % 8), z: -0.4, rx: Math.PI / 2, s: 0, c: COL.cobalt };
  if (bead < 6) return { ...BUMPERS[bead], rx: TILT, s: 0.62, c: bead % 2 ? COL.mint : COL.sun };
  return { x: 0, y: 0, z: -1, rx: TILT, s: 0, c: COL.sun };
}
