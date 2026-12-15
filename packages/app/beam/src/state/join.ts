import { defineCell, defineCommand } from '@lib/state-next';

/**
 * Why the invitation this device last tried couldn't be used, in the
 * inviting device's words, or `null` when it could or none has failed.
 */
export const $joinFailure = defineCell<string | null>(() => null);

/**
 * An invitation was refused, for `reason`. Given `null` when another is
 * tried, so the last one's answer isn't shown against it.
 */
export const $joinFailed = defineCommand(
  [$joinFailure],
  ([, setJoinFailure]) =>
    (reason: string | null) => {
      setJoinFailure(reason);
    },
);
