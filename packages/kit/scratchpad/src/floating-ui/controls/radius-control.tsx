import { For } from 'solid-js';
import type { RadiusScale } from '@lib/design';
import { Flex, RadioGroupItem, RadioGroupRoot } from '@lib/ui';
import { ControlLabel } from './control-label';

const RADII = ['1', '2', '3', '4', '5', '6'] as const;

/**
 * The surface's border radius. Stays a radio group where the named axes
 * went segmented: it's a six-step numeric ramp, and a track of bare
 * digits reads as a scale to sample rather than a set of modes to pick.
 */
export const RadiusControl = (props: {
  value: RadiusScale;
  onValueChange: (radius: RadiusScale) => void;
}) => (
  <Flex as="div" direction="column" gap={2}>
    <ControlLabel label="Radius" />
    <RadioGroupRoot
      testId="control-radius"
      name="radius"
      value={String(props.value)}
      onValueChange={(value) =>
        props.onValueChange(Number(value) as RadiusScale)
      }
      orientation="horizontal"
      aria-label="Radius"
    >
      <For each={RADII}>
        {(option) => (
          <RadioGroupItem value={option} testId={`radius-${option}`}>
            {option}
          </RadioGroupItem>
        )}
      </For>
    </RadioGroupRoot>
  </Flex>
);
