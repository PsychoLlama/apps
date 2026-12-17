import { type ValueOf, gather, seq, task } from '@lib/effects';
import { defineCell, defineCommand } from '@lib/state';
import { toError } from '@lib/observability';
import { $openDevice } from '../device/device';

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

const joinGroupInputs = gather([$openDevice, $joinFailed]);

/**
 * Use another device's invitation, then hand the group's id to `joined`.
 * One that can't be used is kept as `$joinFailure`: an invitation that
 * has expired is an answer to show, not a failure of the page.
 */
export const $joinGroup = seq([
  joinGroupInputs,
  task(
    ([connection, joinFailed]: ValueOf<typeof joinGroupInputs>) =>
      async (
        code: string,
        joined: (groupId: string) => void,
      ): Promise<void> => {
        joinFailed(null);

        try {
          joined(await connection.join(code));
        } catch (error) {
          joinFailed(toError(error).message);
        }
      },
  ),
]);
