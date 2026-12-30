import { defineContract } from '@lib/messaging/rpc';
import type { SendOptions } from '@lib/messaging/message-port';
import {
  generatePuzzle,
  type Puzzle,
  type PuzzleRecipe,
} from '../features/engine';

/** Generate a puzzle. Holds up the worker until it's done. */
const generate = (recipe: PuzzleRecipe): Puzzle => generatePuzzle(recipe);

/** What the worker answers. */
export const api = defineContract<SendOptions>()({
  requests: { generate },
});

/** The generator worker's RPC surface, as seen by the page. */
export type GeneratorApi = typeof api;
