import { Flex, Switch } from '@lib/ui';
import { ControlLabel } from './control-label';

/** A labeled switch binding one boolean control to the store. */
export const ToggleControl = (props: {
  label: string;

  /** Accessible name, when the visible label leans on a subheading. */
  ariaLabel?: string;
  name: string;
  hint?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) => (
  <Flex as="div" direction="column" gap={2}>
    <ControlLabel label={props.label} hint={props.hint} />
    <Switch
      testId={`control-${props.name}`}
      checked={props.checked}
      onCheckedChange={props.onCheckedChange}
      aria-label={props.ariaLabel ?? props.label}
    />
  </Flex>
);
