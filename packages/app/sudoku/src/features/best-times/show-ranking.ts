import { gather, seq, task, type ValueOf } from '@lib/effects';
import { createLogger, toError } from '@lib/observability';
import { defineCell, defineCommand } from '@lib/state';
import { $autosave } from '../game/autosave';
import { $game } from '../game/game';
import { listSolved } from '../saves/games-db';
import { rankGame, type Ranking } from './ranking';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** How the solved game did. `undefined` until that's worked out. */
export const $ranking = defineCell<Ranking | undefined>(() => undefined);

/** Whether the best times are showing. */
export const $bestTimesOpen = defineCell(() => false);

/** The best times were brought up, or put away. */
export const $bestTimesToggled = defineCommand(
  [$bestTimesOpen],
  ([, write]) =>
    (open: boolean) => {
      write(open);
    },
);

/** A solved game was ranked. Brings up the best times. */
const $gameRanked = defineCommand(
  [$ranking, $bestTimesOpen],
  ([, write], [, setOpen]) =>
    (ranking: Ranking) => {
      write(ranking);
      setOpen(true);
    },
);

type ShowRankingDeps = readonly [
  ValueOf<typeof $game>,
  ValueOf<typeof $autosave>,
  ValueOf<typeof $gameRanked>,
];

/**
 * Ranks the game that was just solved and shows how it did. Does nothing
 * for a game that couldn't be saved.
 */
export const $showRanking = seq([
  gather([$game, $autosave, $gameRanked]),
  task(([game, autosave, gameRanked]: ShowRankingDeps) => async () => {
    const { id, puzzle } = game;
    if (id === undefined || !puzzle) return;

    // The game has to be on record as solved before it can be ranked. If
    // that's already under way, saving again changes nothing.
    await autosave.save();

    try {
      const ranking = rankGame(await listSolved(puzzle.difficulty), id);
      if (ranking) gameRanked(ranking);
    } catch (error) {
      logger.error('Failed to read the best times.', {
        error: toError(error),
      });
    }
  }),
]);
