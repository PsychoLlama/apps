import { task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import type { Difficulty, Puzzle, PuzzleRecipe } from '../../engine';
import { countStock, stockPuzzle } from '../../saves/games-db';
import { $generator } from '../generator';
import { $stock } from '../stock';

vi.mock('../../saves/games-db');

const generate = vi.fn<(recipe: PuzzleRecipe) => Promise<Puzzle>>();

/** What the database would hold. */
let stock: Map<Difficulty, number>;

const createEffects = () => {
  const effects = createTestController();
  effects.replace(
    $generator,
    task(() => generate),
  );
  return effects;
};

const countAll = () => Object.fromEntries(stock);

const FULL = { beginner: 3, easy: 3, medium: 3, hard: 3, extreme: 3 };

beforeEach(() => {
  vi.resetAllMocks();
  stock = new Map();

  generate.mockImplementation(async (recipe) => ({
    ...recipe,
    id: recipe.seed,
    givens: [],
    solution: [],
  }));
  vi.mocked(countStock).mockImplementation(async () => new Map(stock));
  vi.mocked(stockPuzzle).mockImplementation(async ({ difficulty }) => {
    stock.set(difficulty, (stock.get(difficulty) ?? 0) + 1);
  });
});

describe('$stock', () => {
  it('fills up every difficulty, then stops', async () => {
    await using effects = createEffects();
    effects.use($stock);

    await vi.waitFor(() => expect(countAll()).toEqual(FULL));
    expect(generate).toHaveBeenCalledTimes(15);
  });

  it('makes one of each before a second, hardest first', async () => {
    await using effects = createEffects();
    effects.use($stock);

    await vi.waitFor(() => expect(countAll()).toEqual(FULL));
    const order = generate.mock.calls.map(([recipe]) => recipe.difficulty);
    expect(order.slice(0, 6)).toEqual([
      'extreme',
      'hard',
      'medium',
      'easy',
      'beginner',
      'extreme',
    ]);
  });

  it('replaces a puzzle that was taken', async () => {
    await using effects = createEffects();
    const { restock } = effects.use($stock);
    await vi.waitFor(() => expect(countAll()).toEqual(FULL));

    stock.set('hard', 2);
    await vi.waitFor(async () => {
      await restock();
      expect(countAll()).toEqual(FULL);
    });
    expect(generate).toHaveBeenCalledTimes(16);
  });

  it('asks for one puzzle at a time', async () => {
    generate.mockReturnValue(new Promise(() => {}));
    await using effects = createEffects();
    const { restock } = effects.use($stock);

    await vi.waitFor(() => expect(generate).toHaveBeenCalled());
    await restock();

    expect(generate).toHaveBeenCalledOnce();
  });

  it('can try again after a failure', async () => {
    vi.mocked(stockPuzzle).mockRejectedValueOnce(new Error('full'));
    await using effects = createEffects();
    const { restock } = effects.use($stock);
    await vi.waitFor(() => expect(stockPuzzle).toHaveBeenCalledOnce());

    await vi.waitFor(async () => {
      await restock();
      expect(countAll()).toEqual(FULL);
    });
  });
});
