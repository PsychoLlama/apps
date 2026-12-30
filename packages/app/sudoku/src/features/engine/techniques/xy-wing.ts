import { candidatesAmong } from '../board';
import { digitsIn, sizeOf } from '../digit-set';
import { arePeers, SQUARES } from '../grid';
import type { Finder } from './technique';

/**
 * A square with two digits left, X and Y, that sees one with X and Z and
 * another with Y and Z. Whichever it is, one of the others is Z, so
 * nothing that sees both can be. The first square listed is the one in
 * the middle.
 */
export const findXyWing: Finder = (board) => {
  const { candidates } = board;
  const pairs = SQUARES.filter((square) => sizeOf(candidates[square]) === 2);

  for (const pivot of pairs) {
    const wings = pairs.filter(
      (square) =>
        arePeers(pivot, square) &&
        sizeOf(candidates[pivot] & candidates[square]) === 1,
    );

    for (const [index, left] of wings.entries()) {
      for (const right of wings.slice(index + 1)) {
        const shared = candidates[left] & candidates[right];

        // Between them, the wings need both of the pivot's digits, and
        // the same third one.
        if (sizeOf(shared) !== 1 || (shared & candidates[pivot]) !== 0) {
          continue;
        }

        const eliminated = candidatesAmong(
          board,
          SQUARES.filter(
            (square) => arePeers(square, left) && arePeers(square, right),
          ),
          shared,
        );
        if (eliminated.length === 0) continue;

        return {
          kind: 'elimination',
          technique: 'xy-wing',
          squares: [pivot, left, right],
          digits: digitsIn(candidates[pivot] | shared),
          houses: [],
          eliminated,
        };
      }
    }
  }
};
