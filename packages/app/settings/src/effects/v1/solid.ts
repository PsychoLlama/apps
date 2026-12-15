/**
 * The Solid 1 half of `#effects/solid`: how a control reads a plan on
 * `@lib/effects`. `../v2/solid.ts` is the other half.
 *
 * `useClientValue` returns more here than `@lib/effects-next`'s does
 * (`ready`). The controls use only what both have.
 */

import type { Accessor } from 'solid-js';
import type { Plan, Yield } from '@lib/effects';
import { useAction as useFieldAction } from '@lib/effects/solid';

export { useClientValue, useValue } from '@lib/effects/solid';

type AnyFunction = (...args: never[]) => unknown;

/** The arguments the function a plan produces takes. */
type ArgsOf<Output> =
  Yield<Output> extends (...args: infer Args) => unknown ? Args : never;

/**
 * `@lib/effects`'s `useAction`, in the shape `@lib/effects-next`'s has:
 * the function to call, and whether any call is still under way.
 */
export const useAction = <
  Output extends (Yield<Output> extends AnyFunction ? unknown : never),
>(
  plan: Plan<void, Output>,
): readonly [
  run: (...args: ArgsOf<Output>) => void,
  running: Accessor<boolean>,
] => {
  const action = useFieldAction(plan);

  return [action, () => action.pending];
};
