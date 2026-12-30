import { type Component } from 'solid-js';
import { useValue } from '@lib/effects/solid';
import { Text } from '@lib/ui';
import { $game } from './game';
import { $checkResult, type CheckResult } from './take-hint';
import * as css from './check-status.css';

const describe = ({ kind, count }: CheckResult): string => {
  const noun = kind === 'validate' ? 'mistake' : 'mismatch';
  if (count === 1) return `1 ${noun}`;
  return `${count || 'No'} ${noun}${kind === 'validate' ? 's' : 'es'}`;
};

/** What the last check found, until the next move. */
export const CheckStatus: Component = () => {
  const game = useValue($game);
  const result = useValue($checkResult);

  const message = () => {
    const current = result();
    return current?.moves === game().moves.length ? describe(current) : '';
  };

  return (
    <Text
      as="p"
      role="status"
      size={2}
      align="center"
      color="lowContrast"
      selectable={false}
      class={css.status}
    >
      {message()}
    </Text>
  );
};
