import { Match, Switch } from 'solid-js';
import { Text } from '@lib/ui';
import { AttributeLiteral } from './attribute-literal';
import type { AttributeValue as Value } from './log-context';
import * as css from './log-entry.css';

/**
 * One attribute value, styled by its JSON type so a glance tells `"3"`
 * from `3`, colored the way Chrome DevTools colors inspected values:
 * strings as cyan JSON literals, quoted and escaped so their bounds are
 * unambiguous, numbers and booleans as violet literals, `null` muted,
 * arrays and empty objects as compact JSON.
 */
export const AttributeValue = (props: { value: Value }) => (
  <Switch
    fallback={
      <AttributeLiteral>{JSON.stringify(props.value)}</AttributeLiteral>
    }
  >
    <Match when={typeof props.value === 'string'}>
      <AttributeLiteral class={css.string}>
        {JSON.stringify(props.value)}
      </AttributeLiteral>
    </Match>
    <Match
      when={typeof props.value === 'number' || typeof props.value === 'boolean'}
    >
      <AttributeLiteral class={css.primitive}>
        {JSON.stringify(props.value)}
      </AttributeLiteral>
    </Match>
    <Match when={props.value === null}>
      <Text as="span" size={1} color="lowContrast" selectable>
        null
      </Text>
    </Match>
  </Switch>
);
