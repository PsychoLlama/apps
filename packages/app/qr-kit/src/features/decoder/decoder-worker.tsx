import { type Component } from 'solid-js';
import { useClientValue } from '@lib/effects-next/solid';
import { $decoder } from './decoder';

/**
 * Keeps the decoder worker alive for the life of the app. Mount it once
 * at the app root, outside the routes: a route that held the worker
 * would tear it down and start it again on every navigation.
 *
 * Starts once the client mounts, since a worker can't run during SSG.
 * It's warm by the time a camera goes live, and outlives camera sessions.
 */
export const DecoderWorker: Component = () => {
  useClientValue($decoder);

  return null;
};
