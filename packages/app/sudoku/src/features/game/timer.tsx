import { createEffect, Show, type Component } from 'solid-js';
import { useClientValue, useValue } from '@lib/effects/solid';
import { Text } from '@lib/ui';
import type { Difficulty } from '../engine';
import { $clock, $secondsPlayed } from './clock';
import { formatTime } from './format-time';
import { $game, isSolved } from './game';
import * as css from './timer.css';

interface TimerProps {
  /** Which game to time. Shows nothing until it's the one in play. */
  difficulty: Difficulty | undefined;
}

/** How long the game has been played. Stops the clock once it's solved. */
export const Timer: Component<TimerProps> = (props) => {
  const game = useValue($game);
  const seconds = useValue($secondsPlayed);
  const clock = useClientValue($clock);

  const ready = () => {
    const { puzzle } = game();
    return puzzle !== undefined && puzzle.difficulty === props.difficulty;
  };

  createEffect(
    () => (isSolved(game()) ? clock() : undefined),
    (running) => running?.stop(),
  );

  return (
    <Show when={ready()}>
      <Text
        as="span"
        testId="timer"
        role="timer"
        aria-label="Time played"
        color="lowContrast"
        selectable={false}
        class={css.timer}
      >
        {formatTime(seconds())}
      </Text>
    </Show>
  );
};
