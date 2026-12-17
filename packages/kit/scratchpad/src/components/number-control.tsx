import { Flex, Text, TextField } from '@lib/ui';
import { ControlLabel } from './control-label';
import * as css from './control.css';

/**
 * A labeled number field binding one pixel-valued control to the store.
 * A field over a slider: these are exact values you want to type and
 * step, not a range to sweep, and the field shows the number outright.
 *
 * Commits on `input` so the window re-places as you step, but only for a
 * value the browser parsed — mid-edit an empty or half-typed field reads
 * back as `''`, and coercing that would snap the control to zero.
 */
export const NumberControl = (props: {
  label: string;

  /** Accessible name, when the visible label leans on a subheading. */
  ariaLabel?: string;
  name: string;
  value: number;

  /** Floor, where one is real. Omit where the control takes negatives. */
  min?: number;
  onValueChange: (value: number) => void;
}) => (
  <Flex as="div" direction="column" gap={2} class={css.numberControl}>
    <ControlLabel label={props.label} />
    <TextField
      testId={`control-${props.name}`}
      type="number"
      value={String(props.value)}
      onInput={(event) => {
        const next = event.currentTarget.valueAsNumber;
        if (Number.isNaN(next)) return;

        props.onValueChange(next);
      }}
      min={props.min}
      right={
        <Text as="span" size={1} selectable={false} class={css.hint}>
          px
        </Text>
      }
      aria-label={props.ariaLabel ?? props.label}
      autocomplete="off"
      autocapitalize={undefined}
      enterkeyhint={undefined}
    />
  </Flex>
);
