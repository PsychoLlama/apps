import { createSignal, omit, untrack } from 'solid-js';
import type { Listing } from '#gallery';
import Select, { type SelectEntry, type SelectProps } from './select';
import * as css from './select.gallery.css';

const ROLES: ReadonlyArray<SelectEntry> = [
  { value: 'owner', label: 'Owner', disabled: true },
  { value: 'admin', label: 'Admin' },
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
];

/** Grouped, and more than a stage can hold, so the list has to scroll. */
const TIME_ZONES: ReadonlyArray<SelectEntry> = [
  { value: 'UTC', label: 'UTC' },
  {
    label: 'Americas',
    options: [
      { value: 'America/Los_Angeles', label: 'Los Angeles' },
      { value: 'America/Denver', label: 'Denver' },
      { value: 'America/Chicago', label: 'Chicago' },
      { value: 'America/New_York', label: 'New York' },
      { value: 'America/Sao_Paulo', label: 'São Paulo' },
    ],
  },
  {
    label: 'Europe',
    options: [
      { value: 'Europe/London', label: 'London' },
      { value: 'Europe/Paris', label: 'Paris' },
      { value: 'Europe/Berlin', label: 'Berlin' },
      { value: 'Europe/Athens', label: 'Athens' },
    ],
  },
  {
    label: 'Asia Pacific',
    options: [
      { value: 'Asia/Kolkata', label: 'Kolkata' },
      { value: 'Asia/Singapore', label: 'Singapore' },
      { value: 'Asia/Tokyo', label: 'Tokyo' },
      { value: 'Australia/Sydney', label: 'Sydney' },
      { value: 'Pacific/Auckland', label: 'Auckland' },
    ],
  },
];

/** What a cell can vary. */
interface DemoProps extends Pick<
  SelectProps,
  | 'value'
  | 'disabled'
  | 'skeleton'
  | 'size'
  | 'variant'
  | 'listVariant'
  | 'color'
> {
  /** Which setting it picks. Time zones are grouped, and scroll. */
  setting: 'role' | 'timeZone';
}

/** One select with its own state, in a box with room for its list. */
const Demo = (props: Partial<DemoProps>) => {
  const [value, setValue] = createSignal(untrack(() => props.value));

  // Spread, since naming an unset prop would override its default.
  const rest = omit(props, 'setting', 'value');
  const zoned = () => props.setting === 'timeZone';

  return (
    <div class={css.stage[props.setting ?? 'role']}>
      <Select
        {...rest}
        aria-label={zoned() ? 'Time zone' : 'Role'}
        testId="select"
        placeholder={zoned() ? 'Choose a time zone' : 'Choose a role'}
        options={zoned() ? TIME_ZONES : ROLES}
        value={value()}
        onValueChange={setValue}
      />
    </div>
  );
};

// Near the start of the list, so it opens short and grows as it scrolls.
const DENVER = { setting: 'timeZone', value: 'America/Denver' } as const;

/** Gallery listing for `Select`. Every cell is a trigger. */
export default {
  title: 'Select',
  group: 'form',
  render: (props) => <Demo {...props} />,
  sections: [
    {
      title: 'Variant',
      columns: [
        { title: 'Surface', props: { variant: 'surface', value: 'editor' } },
        { title: 'Soft', props: { variant: 'soft', value: 'editor' } },
        { title: 'Ghost', props: { variant: 'ghost', value: 'editor' } },
      ],
      rows: [
        { title: 'Accent', props: { color: 'accent' } },
        { title: 'Neutral', props: { color: 'neutral' } },
      ],
    },
    {
      title: 'Size',
      columns: [
        { title: '1', props: { ...DENVER, size: 1 } },
        { title: '2', props: { ...DENVER, size: 2 } },
        { title: '3', props: { ...DENVER, size: 3 } },
      ],
    },
    {
      title: 'List',
      columns: [
        { title: 'Solid', props: { ...DENVER, listVariant: 'solid' } },
        { title: 'Soft', props: { ...DENVER, listVariant: 'soft' } },
      ],
    },
    {
      title: 'State',
      columns: [
        { title: 'Surface', props: { variant: 'surface' } },
        { title: 'Soft', props: { variant: 'soft' } },
        { title: 'Ghost', props: { variant: 'ghost' } },
      ],
      rows: [
        { title: 'Placeholder', props: {} },
        { title: 'Disabled', props: { value: 'editor', disabled: true } },
        { title: 'Skeleton', props: { value: 'editor', skeleton: true } },
      ],
    },
  ],
} satisfies Listing<DemoProps>;
