export const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Which section is in the middle of the screen, as a number between 0 and centres.length - 1. */
export function progressAt(centres: number[], viewCentre: number): number {
  if (viewCentre <= centres[0]) return 0;
  for (let i = 0; i < centres.length - 1; i++) {
    if (viewCentre < centres[i + 1]) return i + (viewCentre - centres[i]) / (centres[i + 1] - centres[i]);
  }
  return centres.length - 1;
}

export function blend(p: number, poses = 5): { from: number; to: number; t: number } {
  const from = Math.min(poses - 2, Math.floor(p));
  return { from, to: from + 1, t: smoothstep(0.2, 0.8, p - from) };
}

/** 1 while the 3D layer is needed, 0 after the last section left the screen. */
export function fadeAt(lastBottom: number, viewBottom: number, viewHeight: number): number {
  return 1 - smoothstep(lastBottom + viewHeight * 0.05, lastBottom + viewHeight * 0.55, viewBottom);
}
