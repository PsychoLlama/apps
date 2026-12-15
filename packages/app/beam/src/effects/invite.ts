import { type ValueOf, gather, seq, task } from '@lib/effects-next';
import { toError } from '@lib/observability';
import { encodeQr } from '../platform/qr-code';
import { $inviteOpened, $joinFailed, inviteLink } from '../state';
import { $openDevice } from './device';

const openInviteInputs = gather([$openDevice, $inviteOpened]);

/**
 * Make an invitation to a group and show it. It lets one device in,
 * once, in the next ten minutes, while this device stays open.
 */
export const $openInvite = seq([
  openInviteInputs,
  task(
    ([connection, inviteOpened]: ValueOf<typeof openInviteInputs>) =>
      async (groupId: string) => {
        const code = await connection.invite(groupId);
        const link = inviteLink(window.location.origin, code);

        inviteOpened({ groupId, code, link, grid: await encodeQr(link) });
      },
  ),
]);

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
