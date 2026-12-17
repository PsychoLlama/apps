import { type Component } from 'solid-js';
import { useValue } from '@lib/effects/solid';
import { $followFeed } from '../state';

/**
 * Keeps the feed for the life of the app. Mount it once at the app root,
 * outside the routes, so it's listening whenever the device answers.
 */
export const FeedSession: Component = () => {
  useValue($followFeed);

  return null;
};
