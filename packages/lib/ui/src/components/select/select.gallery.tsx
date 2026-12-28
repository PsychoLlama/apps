import { createSignal, untrack } from 'solid-js';
import type { Listing } from '#gallery';
import Select, { type SelectEntry } from './select';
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
interface DemoProps {
  options: ReadonlyArray<SelectEntry>;
  value: string | undefined;
  disabled: boolean;
  seat: css.StageSeat;
}

/** One select with its own state, seated in a box that clips it. */
const Demo = (props: Partial<DemoProps>) => {
  const [value, setValue] = createSignal(untrack(() => props.value));

  return (
    <div class={css.seated[props.seat ?? 'middle']}>
      <Select
        aria-label="Choice"
        testId="select"
        placeholder="Choose one"
        options={props.options ?? FRUIT}
        value={value()}
        onValueChange={setValue}
        disabled={props.disabled}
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
  ],
} satisfies Listing<DemoProps>;
