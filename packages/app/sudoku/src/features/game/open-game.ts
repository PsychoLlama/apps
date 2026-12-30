import { gather, seq, task, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { createSeed, type Difficulty, type Puzzle } from '../engine';
import { $generator } from '../puzzles/generator';
import { $stock } from '../puzzles/stock';
import { openGame, startGame } from '../saves/games-db';
import { freshProgress } from '../saves/progress';
import { $clock, type Clock } from './clock';
import { $gameOpened } from './game';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

// Trouble reading a save shouldn't keep anyone from a new game.
const loadGame = async (difficulty: Difficulty) => {
  try {
    return await openGame(difficulty);
  } catch (error) {
    logger.error('Failed to load the saved game.', { error: toError(error) });
    return undefined;
  }
};

/** Record a new game. If that fails, it can be played but not saved. */
const createGame = async (puzzle: Puzzle) => {
  try {
    return await startGame(puzzle);
  } catch (error) {
    logger.error('Failed to record a new game.', { error: toError(error) });
    return { ...freshProgress(puzzle), id: undefined, puzzle };
  }
};

type OpenGameDeps = readonly [
  ValueOf<typeof $generator>,
  ValueOf<typeof $stock>,
  Clock,
  ValueOf<typeof $gameOpened>,
];

/**
 * Picks up the unfinished game at a difficulty, or starts one. Generates
 * a puzzle on the spot if none are in stock. If another game is asked for
 * in the meantime, only the last one opens.
 */
export const $openGame = seq([
  gather([$generator, $stock, $clock, $gameOpened]),
  task(([generate, stock, clock, gameOpened]: OpenGameDeps) => {
    let latest = 0;

    return async (difficulty: Difficulty) => {
      latest += 1;
      const request = latest;
      const outdated = () => request !== latest;

      let game: Awaited<ReturnType<typeof createGame>> | undefined =
        await loadGame(difficulty);
      if (outdated()) return;

      if (!game) {
        const puzzle = await generate({ difficulty, seed: createSeed() });
        if (outdated()) return;
        game = await createGame(puzzle);
        if (outdated()) return;
      }

      clock.restart(game.elapsed);
      gameOpened(game);

      // It may have come out of the stock.
      void stock.restock();
    };
  }),
]);
