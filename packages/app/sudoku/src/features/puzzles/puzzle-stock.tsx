import type { Component } from 'solid-js';
import { useClientValue } from '@lib/effects/solid';
import { $stock } from './stock';

/**
 * Keeps puzzles in stock while mounted, whatever page is showing. Renders
 * nothing.
 */
export const PuzzleStock: Component = () => {
  useClientValue($stock);
  return null;
};
