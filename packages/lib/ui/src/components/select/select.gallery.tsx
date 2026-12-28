import { createSignal, untrack } from 'solid-js';
import type { Listing } from '#gallery';
import Select, { type SelectOption } from './select';
import * as css from './select.gallery.css';

const FRUIT: ReadonlyArray<SelectOption> = [
  { value: 'apple', label: 'Apple' },
  { value: 'apricot', label: 'Apricot' },
  { value: 'banana', label: 'Banana' },
  { value: 'grape', label: 'Grape', disabled: true },
  { value: 'orange', label: 'Orange' },
];

/** More than any stage can hold, so the list has to scroll. */
const HOURS: ReadonlyArray<SelectOption> = Array.from(
  { length: 24 },
  (_item, hour) => {
    const time = `${String(hour).padStart(2, '0')}:00`;
    return { value: time, label: time };
  },
);

/** What a cell can vary. */
interface DemoProps {
  options: ReadonlyArray<SelectOption>;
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
