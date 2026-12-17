import type { JSX } from '@solidjs/web';
import { Text } from '@lib/ui';

/** Axis title shown above a column or beside a row. */
export const AxisHeader = (props: {
  title: string;
  class?: JSX.ClassValue;
}) => (
  <Text
    as="span"
    size={1}
    weight="medium"
    color="lowContrast"
    selectable={false}
    class={props.class}
  >
    {props.title}
  </Text>
);
