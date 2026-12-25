/**
 * What the pocket watch's controls are set to. The watch's own state (time,
 * wind, camera) lives in the stage and changes every frame, so only what the
 * page renders is kept here.
 */

import { defineCommand, defineStore } from '@lib/state';
import type { PartId } from './parts';
import type { ViewId } from './stage';

export interface PocketWatchState {
  /** Whether the 3D scene has finished building. */
  status: 'loading' | 'ready' | 'failed';

  /** Last framing picked, or nothing once the slider has overridden it. */
  view: ViewId | null;

  /** How far apart the layers are, 0 to 100. */
  apart: number;

  /** Clock speed as a multiple of real time. */
  rate: number;

  /** Whether ticking is audible. */
  sound: boolean;

  /** Mainspring wind, 0 to 1. */
  reserve: number;

  /** The part whose details are open. */
  part: PartId | undefined;
}

export const $pocketWatch = defineStore<PocketWatchState>(() => ({
  status: 'loading',
  view: 'dial',
  apart: 0,
  rate: 1,
  sound: false,
  reserve: 0,
  part: undefined,
}));

/** One or more controls changed. */
export const $pocketWatchChanged = defineCommand(
  [$pocketWatch],
  ([, write]) =>
    (change: Partial<PocketWatchState>) => {
      write((draft) => {
        Object.assign(draft, change);
      });
    },
);
