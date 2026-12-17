import { For } from 'solid-js';
import { Flex, SegmentedControlItem, SegmentedControlRoot } from '@lib/ui';
import { ControlLabel } from './control-label';

/**
 * A labeled segmented control binding one named-mode axis to the store.
 * Every option here is a mode with a word for it, so a track of exclusive
 * segments reads better than a column of radios.
 */
export const ChoiceControl = <Value extends string>(props: {
  label: string;
  name: string;
  value: Value;
  options: readonly Value[];
  onValueChange: (value: Value) => void;
}) => {
  return (
    <Flex as="div" direction="column" align="start" gap={2}>
      <ControlLabel label={props.label} />
      <SegmentedControlRoot
        testId={`control-${props.name}`}
        name={props.name}
        value={props.value}
        onValueChange={(value) => props.onValueChange(value as Value)}
        aria-label={props.label}
      >
        <For each={props.options}>
          {(option) => (
            <SegmentedControlItem
              value={option}
              testId={`${props.name}-${option}`}
            >
              {option}
            </SegmentedControlItem>
          )}
        </For>
      </SegmentedControlRoot>
    </Flex>
  );
};
