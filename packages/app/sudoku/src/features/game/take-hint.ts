import { gather, seq, task, type ValueOf } from '@lib/effects';
import { $clock, type Clock } from './clock';
import { $hintTaken, type HintKind } from './game';

/** Record that the player took a hint, and when. */
export const $takeHint = seq([
  gather([$hintTaken, $clock]),
  task(
    ([hintTaken, clock]: readonly [ValueOf<typeof $hintTaken>, Clock]) =>
      (kind: HintKind): void => {
        hintTaken({ kind, elapsed: clock.read() });
      },
  ),
]);
