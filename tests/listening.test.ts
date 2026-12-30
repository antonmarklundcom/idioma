import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildListenItems } from '@/lib/listening';

// The listening questions are dealt by the computer from the lessons' own words, so the
// failure to guard against is an unfair one: two right answers, or no right answer.

const lesson = (id: string, words: [term: string, gloss: string][]) => ({
  id,
  content: { vocab: words.map(([term, gloss]) => ({ term, gloss })) },
});

const FOOD = lesson('food', [
  ['el pan', 'brödet'],
  ['el agua', 'vattnet'],
  ['la carne', 'köttet'],
  ['el queso', 'osten'],
]);

/** Repeatable "random" numbers, so a failure can be reproduced. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

describe('buildListenItems', () => {
  it('asks about real words, with three different options and one marked right', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const items = buildListenItems([FOOD], 4, seeded(seed));
      assert.equal(items.length, 4);
      for (const item of items) {
        const [term, gloss] = [item.term, item.options[item.correctIndex]];
        const source = FOOD.content.vocab[item.vocabIndex];
        assert.deepEqual({ term, gloss }, { term: source.term, gloss: source.gloss });
        assert.equal(new Set(item.options).size, 3);
      }
      assert.equal(new Set(items.map((i) => i.term)).size, 4, 'no word twice in a round');
    }
  });

  it('never offers another right meaning of the same word as a wrong answer', () => {
    const more = lesson('more', [
      ['El pan', 'limpan'],
      ['el vino', 'vinet'],
    ]);
    for (let seed = 1; seed <= 50; seed++) {
      for (const item of buildListenItems([FOOD, more], 10, seeded(seed))) {
        if (item.term.toLowerCase() !== 'el pan') continue;
        const both = item.options.includes('brödet') && item.options.includes('limpan');
        assert.equal(both, false, 'both meanings of "el pan" were offered');
      }
    }
  });

  it('keeps to the limit', () => {
    assert.equal(buildListenItems([FOOD], 2, seeded(7)).length, 2);
  });

  it('deals nothing when there are too few meanings to choose between', () => {
    assert.deepEqual(buildListenItems([], 4), []);
    assert.deepEqual(buildListenItems([lesson('x', [['a', 'b'], ['c', 'd']])], 4), []);
    assert.deepEqual(buildListenItems([{ id: 'x', content: null }], 4), []);
  });
});
