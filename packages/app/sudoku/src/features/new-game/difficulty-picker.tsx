import { type Component } from 'solid-js';
import { Flex, Select, Text } from '@lib/ui';
import * as css from './difficulty-picker.css';

/** Every difficulty, easiest first. */
const DIFFICULTIES = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
  { value: 'extreme', label: 'Extreme' },
];

/** Picks how hard the next puzzle is. The choice isn't kept anywhere yet. */
export const DifficultyPicker: Component = () => (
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
      options={DIFFICULTIES}
      value="easy"
      onValueChange={() => {}}
    />
  </Flex>
);
