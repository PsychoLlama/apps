/**
 * The forms behind the generator: for each kind of QR code, the fields
 * to fill in and the content their values add up to. How that content
 * is spelled as a code's text is `@crate/qr-code`'s business.
 *
 * Product codes, ISBNs, and VINs are missing on purpose. Those are read
 * off other barcodes, and the same digits in a QR code are only text.
 */

import type { Content, ContentKind } from '@crate/qr-code';

/** The kinds of code the generator makes. */
export type CodeKind = ContentKind;

/**
 * What's typed into one form, by field name. Every value is a string,
 * as inputs hold them. A toggle is `'true'` or empty.
 */
export type FormValues = Readonly<Record<string, string>>;

interface FieldBase<Name extends string> {
  /** Keys the field's value in the form's {@link FormValues}. */
  name: Name;

  /** The field's visible label. */
  label: string;

  /** Leaves the field out while it doesn't apply. Shown when absent. */
  when?: (values: Readonly<Record<Name, string>>) => boolean;
}

/** The single-line inputs a field can be, by `<input>` type. */
export type InputType =
  'text' | 'email' | 'tel' | 'url' | 'number' | 'datetime-local';

/** A field that's typed into. */
export interface InputField<
  Name extends string = string,
> extends FieldBase<Name> {
  /**
   * The kind of input: an `<input>` type, or `multiline` for a text
   * area.
   */
  input: InputType | 'multiline';

  /** Whether the form can be submitted without it. */
  required?: boolean;

  /** An example of what goes here. */
  placeholder?: string;

  /** How a phone keyboard capitalizes. Off when absent. */
  capitalize?: 'words' | 'sentences';

  /** Smallest number allowed, for a `number` input. */
  min?: number;

  /** Largest number allowed, for a `number` input. */
  max?: number;
}

/** A yes-or-no field. Its value is `'true'` or empty. */
export interface ToggleField<
  Name extends string = string,
> extends FieldBase<Name> {
  input: 'toggle';
}

/** A field with a few fixed answers. Starts on the first. */
export interface ChoiceField<
  Name extends string = string,
> extends FieldBase<Name> {
  input: 'choice';

  /** The answers, in order. */
  options: readonly { value: string; label: string }[];
}

/** One field of a form. */
export type Field<Name extends string = string> =
  InputField<Name> | ToggleField<Name> | ChoiceField<Name>;

/** The form for one kind of code. */
export interface CodeForm<Name extends string = string> {
  /** The fields, in reading order. */
  fields: readonly Field<Name>[];

  /** The content the fields' values add up to. */
  content: (values: Readonly<Record<Name, string>>) => Content;
}

// Infers the field names from `fields`, which types `content`'s values.
const defineForm = <Name extends string>(form: CodeForm<Name>): CodeForm =>
  form;

// A local date and time (`2026-12-07T15:00`) as epoch milliseconds.
const moment = (local: string): number => new Date(local).getTime();

const url = defineForm({
  fields: [
    {
      name: 'url',
      label: 'URL',
      input: 'url',
      required: true,
      placeholder: 'https://example.com',
    },
  ],
  content: (values) => ({ kind: 'url', url: values.url }),
});

const text = defineForm({
  fields: [
    {
      name: 'text',
      label: 'Text',
      input: 'multiline',
      required: true,
      capitalize: 'sentences',
    },
  ],
  content: (values) => ({ kind: 'text', text: values.text }),
});

const WIFI_SECURITY = [
  { value: 'WPA', label: 'WPA' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'None' },
] as const;

const wifi = defineForm({
  fields: [
    { name: 'ssid', label: 'Network name', input: 'text', required: true },
    {
      name: 'security',
      label: 'Security',
      input: 'choice',
      options: WIFI_SECURITY,
    },
    {
      name: 'password',
      label: 'Password',
      input: 'text',
      required: true,
      when: (values) => values.security !== 'nopass',
    },
    { name: 'hidden', label: 'Hidden network', input: 'toggle' },
  ],
  content: (values) => ({
    kind: 'wifi',
    ssid: values.ssid,
    security:
      WIFI_SECURITY.find((option) => option.value === values.security)?.value ??
      'WPA',
    password: values.password,
    hidden: values.hidden === 'true',
  }),
});

const contact = defineForm({
  fields: [
    {
      name: 'firstName',
      label: 'First name',
      input: 'text',
      required: true,
      capitalize: 'words',
    },
    {
      name: 'lastName',
      label: 'Last name',
      input: 'text',
      capitalize: 'words',
    },
    { name: 'phone', label: 'Phone', input: 'tel' },
    { name: 'email', label: 'Email', input: 'email' },
    {
      name: 'organization',
      label: 'Organization',
      input: 'text',
      capitalize: 'words',
    },
    { name: 'title', label: 'Job title', input: 'text', capitalize: 'words' },
    { name: 'website', label: 'Website', input: 'url' },
    {
      name: 'address',
      label: 'Address',
      input: 'text',
      capitalize: 'words',
    },
    {
      name: 'note',
      label: 'Note',
      input: 'multiline',
      capitalize: 'sentences',
    },
  ],
  content: (values) => ({ kind: 'contact', ...values }),
});

const email = defineForm({
  fields: [
    { name: 'to', label: 'To', input: 'email', required: true },
    {
      name: 'subject',
      label: 'Subject',
      input: 'text',
      capitalize: 'sentences',
    },
    {
      name: 'body',
      label: 'Message',
      input: 'multiline',
      capitalize: 'sentences',
    },
  ],
  content: (values) => ({ kind: 'email', ...values }),
});

const sms = defineForm({
  fields: [
    { name: 'number', label: 'Phone number', input: 'tel', required: true },
    {
      name: 'body',
      label: 'Message',
      input: 'multiline',
      capitalize: 'sentences',
    },
  ],
  content: (values) => ({ kind: 'sms', ...values }),
});

const tel = defineForm({
  fields: [
    { name: 'number', label: 'Phone number', input: 'tel', required: true },
  ],
  content: (values) => ({ kind: 'tel', number: values.number }),
});

const geo = defineForm({
  fields: [
    {
      name: 'latitude',
      label: 'Latitude',
      input: 'number',
      required: true,
      placeholder: '40.6892',
      min: -90,
      max: 90,
    },
    {
      name: 'longitude',
      label: 'Longitude',
      input: 'number',
      required: true,
      placeholder: '-74.0445',
      min: -180,
      max: 180,
    },
    {
      name: 'place',
      label: 'Place name',
      input: 'text',
      capitalize: 'words',
    },
  ],
  content: (values) => ({
    kind: 'geo',
    latitude: Number(values.latitude),
    longitude: Number(values.longitude),
    place: values.place,
  }),
});

const calendar = defineForm({
  fields: [
    {
      name: 'summary',
      label: 'Title',
      input: 'text',
      required: true,
      capitalize: 'sentences',
    },
    { name: 'start', label: 'Starts', input: 'datetime-local', required: true },
    { name: 'end', label: 'Ends', input: 'datetime-local' },
    {
      name: 'location',
      label: 'Location',
      input: 'text',
      capitalize: 'words',
    },
    {
      name: 'description',
      label: 'Description',
      input: 'multiline',
      capitalize: 'sentences',
    },
  ],
  content: (values) => ({
    kind: 'calendar',
    summary: values.summary,
    start: moment(values.start),
    end: values.end ? moment(values.end) : undefined,
    location: values.location,
    description: values.description,
  }),
});

/** Every kind's form. Listed in the order the generator offers them. */
export const CODE_FORMS: Readonly<Record<CodeKind, CodeForm>> = {
  url,
  text,
  wifi,
  contact,
  email,
  sms,
  tel,
  geo,
  calendar,
};

/** The kinds the generator offers, in order. */
export const CODE_KINDS = Object.keys(CODE_FORMS) as CodeKind[];

/** A field's value before anything is entered. */
const initialValue = (field: Field): string =>
  field.input === 'choice' ? (field.options[0]?.value ?? '') : '';

/** A kind's form as it starts: blank, each choice on its first answer. */
export const emptyValues = (kind: CodeKind): Record<string, string> =>
  Object.fromEntries(
    CODE_FORMS[kind].fields.map((field) => [field.name, initialValue(field)]),
  );

/** The fields of a kind's form that apply to what's entered so far. */
export const visibleFields = (
  kind: CodeKind,
  values: FormValues,
): readonly Field[] =>
  CODE_FORMS[kind].fields.filter((field) => field.when?.(values) ?? true);

/**
 * The content a form's values add up to, for a code of the given kind.
 * Fields missing from `values` count as blank.
 */
export const formContent = (kind: CodeKind, values: FormValues): Content =>
  CODE_FORMS[kind].content({ ...emptyValues(kind), ...values });
