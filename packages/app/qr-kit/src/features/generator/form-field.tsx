import { For, Match, Show, Switch, type Component } from 'solid-js';
import {
  Checkbox,
  Flex,
  SegmentedControlItem,
  SegmentedControlRoot,
  Text,
  TextArea,
  TextField,
} from '@lib/ui';
import type { Field, InputField, InputType } from './forms';
import * as css from './page.css';

interface FormFieldProps {
  /** The field to show. */
  field: Field;

  /** The field's value as it stands. */
  value: string;

  /** Whether it's the form's only field, which takes the whole row. */
  alone: boolean;

  /** Called with the field's new value on every edit. */
  onChange: (value: string) => void;
}

// The field, if it's one that's typed into.
const typed = (field: Field): InputField | false =>
  field.input !== 'toggle' && field.input !== 'choice' && field;

/**
 * One field of the generator's form: its label over the control its
 * kind of input calls for. A toggle is a checkbox that carries its own
 * label.
 */
export const FormField: Component<FormFieldProps> = (props) => {
  const id = () => `generate-${props.field.name}`;
  const labelId = () => `${id()}-label`;

  return (
    <Switch>
      <Match when={props.field.input === 'toggle'}>
        <Checkbox
          testId={id()}
          class={css.wide}
          checked={props.value === 'true'}
          onCheckedChange={(checked) => props.onChange(checked ? 'true' : '')}
        >
          {props.field.label}
        </Checkbox>
      </Match>

      <Match when={props.field.input === 'choice' && props.field}>
        {(field) => (
          <Flex as="div" direction="column" gap={1} class={css.wide}>
            <Text
              as="span"
              id={labelId()}
              size={2}
              weight="medium"
              selectable={false}
            >
              {field().label}
            </Text>

            <SegmentedControlRoot
              testId={id()}
              name={field().name}
              value={props.value}
              onValueChange={(next) => props.onChange(next)}
              aria-labelledby={labelId()}
            >
              <For each={field().options}>
                {(option) => (
                  <SegmentedControlItem
                    testId={`${id()}-${option.value}`}
                    value={option.value}
                  >
                    {option.label}
                  </SegmentedControlItem>
                )}
              </For>
            </SegmentedControlRoot>
          </Flex>
        )}
      </Match>

      <Match when={typed(props.field)}>
        {(field) => (
          <Flex
            as="div"
            direction="column"
            gap={1}
            classList={{
              [css.wide]: props.alone || field().input === 'multiline',
            }}
          >
            <Text
              as="label"
              for={id()}
              size={2}
              weight="medium"
              selectable={false}
            >
              {field().label}
            </Text>

            <Show
              when={field().input !== 'multiline'}
              fallback={
                <TextArea
                  testId={id()}
                  id={id()}
                  name={field().name}
                  rows={4}
                  resize="vertical"
                  value={props.value}
                  required={field().required}
                  placeholder={field().placeholder}
                  autocomplete="off"
                  autocapitalize={field().capitalize ?? 'off'}
                  enterkeyhint={undefined}
                  onInput={(event) => props.onChange(event.currentTarget.value)}
                />
              }
            >
              <TextField
                testId={id()}
                id={id()}
                name={field().name}
                // An address gets the URL keyboard without the browser's
                // URL check, which turns away one typed without its
                // scheme. A link's form adds the scheme itself.
                type={
                  field().input === 'url'
                    ? 'text'
                    : (field().input as InputType)
                }
                inputmode={field().input === 'url' ? 'url' : undefined}
                value={props.value}
                required={field().required}
                placeholder={field().placeholder}
                min={field().min}
                max={field().max}
                // Coordinates are fractional. Without this, a number
                // input only takes whole numbers.
                step={field().input === 'number' ? 'any' : undefined}
                // Prose gets spell-checked. Names, addresses, and passwords don't.
                spellcheck={
                  field().capitalize === 'sentences' ? 'true' : 'false'
                }
                autocomplete="off"
                autocapitalize={field().capitalize ?? 'off'}
                enterkeyhint="next"
                onInput={(event) => props.onChange(event.currentTarget.value)}
              />
            </Show>
          </Flex>
        )}
      </Match>
    </Switch>
  );
};
