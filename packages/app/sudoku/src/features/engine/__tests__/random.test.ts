import { createRandom } from '../random';

const ITEMS = Array.from({ length: 20 }, (_item, index) => index);

describe('createRandom', () => {
  it('repeats itself for the same seed', () => {
    const left = createRandom('seed').shuffle(ITEMS);
    const right = createRandom('seed').shuffle(ITEMS);

    expect(left).toEqual(right);
  });

  it('differs between seeds', () => {
    const left = createRandom('seed-1').shuffle(ITEMS);
    const right = createRandom('seed-2').shuffle(ITEMS);

    expect(left).not.toEqual(right);
  });

  it('keeps giving the numbers it always has', () => {
    const random = createRandom('seed');
    const numbers = Array.from({ length: 8 }, () => random.below(1000));

    // Puzzle IDs rely on these. If they change, so does every puzzle.
    expect(numbers).toMatchInlineSnapshot(`
      [
        9,
        356,
        660,
        679,
        200,
        961,
        484,
        758,
      ]
    `);
  });

  it('draws every number in range about equally', () => {
    const random = createRandom('spread');
    const counts = new Array<number>(9).fill(0);
    for (let draw = 0; draw < 9000; draw += 1) counts[random.below(9)] += 1;

    expect(Math.min(...counts)).toBeGreaterThan(850);
    expect(Math.max(...counts)).toBeLessThan(1150);
  });

  it('shuffles a copy, keeping every item', () => {
    const shuffled = createRandom('seed').shuffle(ITEMS);

    expect(shuffled).not.toEqual(ITEMS);
    expect(shuffled.toSorted((left, right) => left - right)).toEqual(ITEMS);
  });
});
