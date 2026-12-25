/** One digit for each rod of the soroban, left to right. */
export type Digits = [number, number, number, number, number];

export const START: Digits = [0, 0, 0, 3, 7];

/** Bead 0 to 24. In each rod, bead 0 is the upper bead (value 5) and beads 1 to 4 are the lower beads, top first. */
export function tapBead(d: Digits, bead: number): Digits {
  const next: Digits = [...d];
  if (!Number.isInteger(bead) || bead < 0 || bead > 24) return next;
  const rod = Math.floor(bead / 5);
  const k = bead % 5;
  const upper = d[rod] >= 5;
  const lower = d[rod] % 5;
  if (k === 0) next[rod] = (upper ? 0 : 5) + lower;
  else next[rod] = (upper ? 5 : 0) + (k - 1 < lower ? k - 1 : k);
  return next;
}

export const readNumber = (d: Digits): string => String(Number(d.join('')));

/** Height of bead k on a rod. */
export function beadY(d: Digits, rod: number, k: number): number {
  if (k === 0) return (d[rod] >= 5 ? 1.17 : 1.78) + 0.1;
  const j = k - 1;
  return (j < d[rod] % 5 ? 0.63 - j * 0.42 : -1.93 + (3 - j) * 0.42) + 0.1;
}
