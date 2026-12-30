import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex, Select, Text } from '@lib/ui';
import { DIFFICULTIES, type Difficulty } from '../engine';
import { $difficulty, $difficultyPicked } from './difficulty';
import * as css from './difficulty-picker.css';

const LABELS: Readonly<Record<Difficulty, string>> = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  extreme: 'Extreme',
};

const OPTIONS = DIFFICULTIES.map((value) => ({ value, label: LABELS[value] }));

/** Picks how hard the next puzzle is. */
export const DifficultyPicker: Component = () => {
  const difficulty = useValue($difficulty);
  const [pickDifficulty] = useAction($difficultyPicked);

  return (
    <Flex as="div" direction="column" gap={2}>
      <Text
        as="label"
        for="difficulty"
        size={2}
        weight="medium"
        selectable={false}
      >
        Difficulty
      </Text>

      <Select
        id="difficulty"
        testId="difficulty"
        size={3}
        color="neutral"
        radius="full"
        class={css.select}
        options={OPTIONS}
        value={difficulty()}
        onValueChange={pickDifficulty}
      />
    </Flex>
  );
};
