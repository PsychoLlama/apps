import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex, Heading, Switch, Text } from '@lib/ui';
import {
  $matchingDigits,
  $matchingDigitsChanged,
  $noteCleanup,
  $noteCleanupChanged,
  $remainingCounts,
  $remainingCountsChanged,
} from './assists';

/** The Assists section: help the game gives while you play. */
export const AssistSettings: Component = () => {
  const matchingDigits = useValue($matchingDigits);
  const [changeMatchingDigits] = useAction($matchingDigitsChanged);
  const remainingCounts = useValue($remainingCounts);
  const [changeRemainingCounts] = useAction($remainingCountsChanged);
  const noteCleanup = useValue($noteCleanup);
  const [changeNoteCleanup] = useAction($noteCleanupChanged);

  return (
    <Flex as="section" direction="column" gap={4}>
      <Heading as="h2" size={4} weight="medium" selectable={false}>
        Assists
      </Heading>

      <AssistToggle
        id="assist-matching-digits"
        label="Highlight matching digits"
        description="Select a digit to see everywhere it appears."
        checked={matchingDigits()}
        onCheckedChange={changeMatchingDigits}
      />
      <AssistToggle
        id="assist-remaining-counts"
        label="Show remaining counts"
        description="See how many of each digit are left on the keypad."
        checked={remainingCounts()}
        onCheckedChange={changeRemainingCounts}
      />
      <AssistToggle
        id="assist-note-cleanup"
        label="Clear notes automatically"
        description="Placing a digit removes it from notes in the same row, column, and box."
        checked={noteCleanup()}
        onCheckedChange={changeNoteCleanup}
      />
    </Flex>
  );
};

interface AssistToggleProps {
  /** `id` of the switch, which also names it in tests. */
  id: string;

  /** What the assist does, in a few words. */
  label: string;

  /** One line on how it helps. */
  description: string;

  /** Whether the assist is on. */
  checked: boolean;

  /** Fires with the next state when it's switched. */
  onCheckedChange: (checked: boolean) => void;
}

/** One assist: its label and description, with a switch at the end. */
const AssistToggle: Component<AssistToggleProps> = (props) => (
  <Flex as="div" justify="between" align="center" gap={4}>
    <Flex as="div" direction="column" gap={1}>
      <Text
        as="label"
        for={props.id}
        size={2}
        weight="medium"
        selectable={false}
      >
        {props.label}
      </Text>
      <Text
        as="p"
        id={`${props.id}-description`}
        size={2}
        color="lowContrast"
        selectable={false}
      >
        {props.description}
      </Text>
    </Flex>

    <Switch
      testId={props.id}
      id={props.id}
      aria-describedby={`${props.id}-description`}
      checked={props.checked}
      onCheckedChange={(checked) => props.onCheckedChange(checked)}
    />
  </Flex>
);
