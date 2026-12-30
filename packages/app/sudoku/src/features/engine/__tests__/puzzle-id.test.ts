import { createSeed, formatPuzzleId, parsePuzzleId } from '../puzzle-id';

describe('puzzle IDs', () => {
  it('writes the version, difficulty, and seed', () => {
    const id = formatPuzzleId({ difficulty: 'hard', seed: 'k3f9x2' });

    expect(id).toBe('v1:hard:k3f9x2');
  });

  it.each(['k3f9x2', '2026-12-30', 'a:b:c'])(
    'reads back the seed %j',
    (seed) => {
      const recipe = { difficulty: 'medium', seed } as const;

      expect(parsePuzzleId(formatPuzzleId(recipe))).toEqual(recipe);
    },
  );

  it.each([
    '',
    'v1',
    'v1:hard',
    'v1:hard:',
    'v1:impossible:seed',
    'v0:hard:seed',
  ])('rejects %j', (id) => {
    expect(parsePuzzleId(id)).toBe(undefined);
  });
});

describe('createSeed', () => {
  it('makes short seeds that differ', () => {
    const seeds = Array.from({ length: 20 }, createSeed);

    expect(new Set(seeds).size).toBe(seeds.length);
    for (const seed of seeds) expect(seed).toMatch(/^[0-9a-z]{1,7}$/);
  });
});
