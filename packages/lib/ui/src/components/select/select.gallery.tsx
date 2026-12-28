import { createSignal, omit, untrack } from 'solid-js';
import type { Listing } from '#gallery';
import Select, { type SelectEntry, type SelectProps } from './select';
import * as css from './select.gallery.css';

const FRUIT: ReadonlyArray<SelectEntry> = [
  { value: 'apple', label: 'Apple' },
  { value: 'apricot', label: 'Apricot' },
  { value: 'banana', label: 'Banana' },
  { value: 'grape', label: 'Grape', disabled: true },
  { value: 'orange', label: 'Orange' },
];

const GROUPED: ReadonlyArray<SelectEntry> = [
  { value: 'any', label: 'Any' },
  {
    label: 'Fruit',
    options: [
      { value: 'apple', label: 'Apple' },
      { value: 'orange', label: 'Orange' },
    ],
  },
  {
    label: 'Vegetables',
    options: [
      { value: 'carrot', label: 'Carrot' },
      { value: 'leek', label: 'Leek' },
    ],
  },
];

const DIVIDED: ReadonlyArray<SelectEntry> = [
  { value: 'any', label: 'Any' },
  {
    options: [
      { value: 'apple', label: 'Apple' },
      { value: 'orange', label: 'Orange' },
    ],
  },
];

/** More than any stage can hold, so the list has to scroll. */
const HOURS: ReadonlyArray<SelectEntry> = Array.from(
  { length: 24 },
  (_item, hour) => {
    const time = `${String(hour).padStart(2, '0')}:00`;
    return { value: time, label: time };
  },
);

/** What a cell can vary. */
interface DemoProps extends Pick<
  SelectProps,
  | 'options'
  | 'value'
  | 'disabled'
  | 'size'
  | 'variant'
  | 'listVariant'
  | 'color'
  | 'radius'
> {
  seat: css.StageSeat;
}

/** One select with its own state, seated in a box that clips it. */
const Demo = (props: Partial<DemoProps>) => {
  const [value, setValue] = createSignal(untrack(() => props.value));

  // Spread, since naming an unset prop would override its default.
  const rest = omit(props, 'seat', 'options', 'value');

  return (
    <div class={css.seated[props.seat ?? 'middle']}>
      <Select
        {...rest}
        aria-label="Choice"
        testId="select"
        placeholder="Choose one"
        options={props.options ?? FRUIT}
        value={value()}
        onValueChange={setValue}
      />
    </div>
  );
};

/** Gallery listing for `Select`. Every cell is a trigger. */
export default {
  title: 'Select',
  group: 'form',
  render: (props) => <Demo {...props} />,
  sections: [
    {
      title: 'Variant',
      columns: [
        { title: 'Surface', props: { variant: 'surface', value: 'banana' } },
        { title: 'Soft', props: { variant: 'soft', value: 'banana' } },
        { title: 'Ghost', props: { variant: 'ghost', value: 'banana' } },
      ],
    },
    {
      title: 'List variant',
      columns: [
        { title: 'Solid', props: { listVariant: 'solid', value: 'banana' } },
        { title: 'Soft', props: { listVariant: 'soft', value: 'banana' } },
      ],
    },
    {
      title: 'Color',
      columns: [
        {
          title: 'Accent',
          props: { color: 'accent', variant: 'soft', value: 'banana' },
        },
        {
          title: 'Neutral',
          props: { color: 'neutral', variant: 'soft', value: 'banana' },
        },
      ],
    },
    {
      title: 'Size',
      columns: [
        { title: '1', props: { size: 1, options: GROUPED, value: 'orange' } },
        { title: '2', props: { size: 2, options: GROUPED, value: 'orange' } },
        { title: '3', props: { size: 3, options: GROUPED, value: 'orange' } },
      ],
    },
    {
      title: 'Radius',
      columns: [
        { title: 'None', props: { radius: 'none', value: 'banana' } },
        { title: 'Small', props: { radius: 'small', value: 'banana' } },
        { title: 'Medium', props: { radius: 'medium', value: 'banana' } },
        { title: 'Large', props: { radius: 'large', value: 'banana' } },
        { title: 'Full', props: { radius: 'full', value: 'banana' } },
      ],
    },
    {
      title: 'State',
      columns: [
        { title: 'Chosen', props: { value: 'banana' } },
        { title: 'Placeholder', props: {} },
        { title: 'Disabled', props: { value: 'banana', disabled: true } },
      ],
    },
    {
      title: 'Groups',
      columns: [
        { title: 'Labelled', props: { options: GROUPED, value: 'orange' } },
        { title: 'Unlabelled', props: { options: DIVIDED, value: 'apple' } },
      ],
    },
    {
      title: 'Position',
      columns: [
        { title: 'Top', props: { seat: 'top' } },
        { title: 'Middle', props: { seat: 'middle' } },
        { title: 'Bottom', props: { seat: 'bottom' } },
      ],
      rows: [
        { title: 'Short', props: { options: FRUIT, value: 'banana' } },
        { title: 'Long', props: { options: HOURS, value: '12:00' } },
      ],
    },
    {
      title: 'Grow on scroll',
      columns: [
        { title: 'Up', props: { options: HOURS, value: '00:00' } },
        { title: 'Down', props: { options: HOURS, value: '23:00' } },
      ],
    },
  ],
} satisfies Listing<DemoProps>;
