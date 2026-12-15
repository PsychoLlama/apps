import { type Component } from 'solid-js';
import { useValue } from '@lib/effects-next/solid';
import { $draft } from './draft';

/**
 * Holds the generator's form for the life of the app. Mount it once at
 * the app root, outside the routes.
 *
 * The form has to outlive its page: "Edit" on a generated code's result
 * leads back to it, and what was typed must still be there. Held here
 * and nowhere else, it lasts until the page is reloaded.
 */
export const DraftSession: Component = () => {
  useValue($draft);

  return null;
};
