import { expect, test } from 'vitest';
import { createDeck, flip, settleMiss, type Card } from '../../src/scene/memory';

const play = (picks: number[]) => {
  let state = { deck: createDeck(), picked: [] as number[] };
  const results = picks.map((i) => {
    const next = flip(state.deck, state.picked, i);
    state = next;
    return next.result;
  });
  return { ...state, results };
};

test('deals eight cards with one pair already found', () => {
  const deck = createDeck();
  expect(deck.map((c) => c.sym)).toEqual([0, 1, 2, 3, 1, 0, 3, 2]);
  expect(deck.map((c, i) => (c.done && c.up ? i : -1)).filter((i) => i >= 0)).toEqual([0, 5]);
});
test('ignores a found card', () => expect(play([0]).results).toEqual(['ignored']));
test('finds a pair', () => {
  const s = play([1, 4]);
  expect(s.results).toEqual(['first', 'match']);
  expect(s.deck[1].done && s.deck[4].done).toBe(true);
  expect(s.picked).toEqual([]);
});
test('a miss blocks a third card until it settles', () => {
  const s = play([1, 2, 3]);
  expect(s.results).toEqual(['first', 'miss', 'ignored']);
  const after = settleMiss(s.deck, s.picked);
  expect(after.picked).toEqual([]);
  expect(after.deck[1].up || after.deck[2].up).toBe(false);
});
test('completes when all pairs are found', () => expect(play([1, 4, 2, 7, 3, 6]).results.at(-1)).toBe('complete'));
test('does not change its input', () => {
  const deck: Card[] = createDeck();
  const picked: number[] = [];
  flip(deck, picked, 1);
  expect(deck[1].up).toBe(false);
  expect(picked).toEqual([]);
});
