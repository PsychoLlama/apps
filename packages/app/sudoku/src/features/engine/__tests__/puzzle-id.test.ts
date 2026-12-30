import { createSeed, formatPuzzleId } from '../puzzle-id';

describe('formatPuzzleId', () => {
  it('writes the version, difficulty, and seed', () => {
    const id = formatPuzzleId({ difficulty: 'hard', seed: 'k3f9x2' });

    expect(id).toBe('v1:hard:k3f9x2');
  });
});

describe('createSeed', () => {
  it('makes short seeds that differ', () => {
    const seeds = Array.from({ length: 20 }, createSeed);

    expect(new Set(seeds).size).toBe(seeds.length);
    for (const seed of seeds) expect(seed).toMatch(/^[0-9a-z]{1,7}$/);
  });
});
