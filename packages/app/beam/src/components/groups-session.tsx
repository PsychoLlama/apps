import { type Component } from 'solid-js';
import { useValue } from '@lib/effects/solid';
import { $followGroups } from '../state';

/**
 * Keeps the list of groups for the life of the app. Mount it once at the
 * app root, outside the routes.
 *
 * The device says what groups it has when it opens and when they change,
 * and not again for a page that asks later.
 */
export const GroupsSession: Component = () => {
  useValue($followGroups);

  return null;
};
