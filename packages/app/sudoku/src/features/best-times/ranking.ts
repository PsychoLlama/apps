import type { SavedGame } from '../saves/games-db';

/** A solved game, for a list of times. */
export interface RankedGame {
  /** The saved game's ID. */
  id: number;

  /** How long it took, in milliseconds. */
  elapsed: number;

  /** When it was solved. Epoch milliseconds. */
  solvedAt: number;
}

/** How a solved game compares to the ones like it. */
export interface Ranking {
  /** The game itself. */
  game: RankedGame;

  /**
   * How many hints it took. Games that took any are only compared to each
   * other.
   */
  hints: number;

  /** Its place by time, from 1. */
  place: number;

  /** The fastest games, fastest first. */
  top: RankedGame[];
}

/** How many games make the list. */
const TOP_COUNT = 10;

/**
 * Compare a game to the solved ones like it. When two took as long, the
 * one solved first wins. `undefined` if the game isn't among them.
 */
export const rankGame = (
  solved: readonly SavedGame[],
  id: number,
): Ranking | undefined => {
  const game = solved.find((other) => other.id === id);
  if (!game) return undefined;

  const { difficulty } = game.puzzle;
  const hinted = game.hints.length > 0;
  const ranked = solved
    .filter(
      (other) =>
        other.puzzle.difficulty === difficulty &&
        other.hints.length > 0 === hinted,
    )
    .map((other) => ({
      id: other.id,
      elapsed: other.elapsed,
      solvedAt: other.solvedAt ?? other.updatedAt,
    }))
    .sort(
      (left, right) =>
        left.elapsed - right.elapsed || left.solvedAt - right.solvedAt,
    );
  const index = ranked.findIndex((other) => other.id === id);

  return {
    game: ranked[index],
    hints: game.hints.length,
    place: index + 1,
    top: ranked.slice(0, TOP_COUNT),
  };
};
