export type Card = { sym: number; up: boolean; done: boolean };
export type Flip = 'ignored' | 'first' | 'match' | 'miss' | 'complete';

const DEAL = [0, 1, 2, 3, 1, 0, 3, 2];

/** Cards 0 and 5 start as a found pair, so the page shows what a pair is. */
export function createDeck(): Card[] {
  return DEAL.map((sym, i) => ({ sym, up: i === 0 || i === 5, done: i === 0 || i === 5 }));
}

export function flip(deck: Card[], picked: number[], i: number): { deck: Card[]; picked: number[]; result: Flip } {
  const card = deck[i];
  if (!card || card.done || card.up || picked.length === 2) return { deck, picked, result: 'ignored' };
  const next = deck.map((c, n) => (n === i ? { ...c, up: true } : c));
  if (picked.length === 0) return { deck: next, picked: [i], result: 'first' };
  const first = picked[0];
  if (next[first].sym !== next[i].sym) return { deck: next, picked: [first, i], result: 'miss' };
  const done = next.map((c, n) => (n === first || n === i ? { ...c, done: true } : c));
  return { deck: done, picked: [], result: done.every((c) => c.done) ? 'complete' : 'match' };
}

export function settleMiss(deck: Card[], picked: number[]): { deck: Card[]; picked: number[] } {
  return { deck: deck.map((c, n) => (picked.includes(n) ? { ...c, up: false } : c)), picked: [] };
}
