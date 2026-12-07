/**
 * The forms behind the generator: for each kind of QR code, the fields
 * to fill in and how their values spell the code's text. The spellings
 * are the ones phone cameras recognize, and the same ones the scanner
 * reads back.
 *
 * Product codes, ISBNs, and VINs are missing on purpose. Those are read
 * off other barcodes, and the same digits in a QR code are only text.
 */

import type { PayloadKind } from '@crate/qr-code';

/** The kinds of code the generator makes. */
export type CodeKind = Extract<
  PayloadKind,
  | 'url'
  | 'text'
  | 'wifi'
  | 'contact'
  | 'email'
  | 'sms'
  | 'tel'
  | 'geo'
  | 'calendar'
>;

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

  /** Spell the code's text from the fields' values. */
  encode: (values: Readonly<Record<Name, string>>) => string;
}

// Infers the field names from `fields`, which types `encode`'s values.
const defineForm = <Name extends string>(form: CodeForm<Name>): CodeForm =>
  form;

// Backslash-escape the characters a format reserves.
const escape = (value: string, reserved: RegExp): string =>
  value.replace(reserved, '\\$&');

// Wi-Fi codes reserve their separators and the quote.
const wifiText = (value: string): string => escape(value, /[\\;,:"]/g);

// vCard and iCalendar reserve their separators, and fold line breaks.
const cardText = (value: string): string =>
  escape(value.trim(), /[\\;,]/g).replace(/\r?\n/g, '\\n');

// A `PROPERTY:value` line, or nothing when the value is blank.
const cardLine = (property: string, value: string): string[] =>
  value.trim() ? [`${property}:${cardText(value)}`] : [];

// A `key=value` query string from the pairs that have a value.
const query = (pairs: Record<string, string>): string => {
  const filled = Object.entries(pairs)
    .filter(([, value]) => value.trim())
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`);

  return filled.length > 0 ? `?${filled.join('&')}` : '';
};

// A number as dialed: its digits and symbols, without the spaces,
// dashes, dots, and brackets it's written with.
const dialed = (value: string): string => value.replace(/[\s().-]/g, '');

// A local date and time (`2026-12-07T15:00`) as iCalendar's UTC form
// (`20261207T200000Z`). Blank or unreadable input is nothing.
const utcStamp = (local: string): string | undefined => {
  const date = new Date(local);
  if (!local || Number.isNaN(date.getTime())) return undefined;

  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
};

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

  // An address without a scheme is taken for a web page.
  encode: (values) => {
    const address = values.url.trim();

    return /^[a-z][a-z\d+.-]*:\/\//i.test(address)
      ? address
      : `https://${address}`;
  },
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
  encode: (values) => values.text,
});

const wifi = defineForm({
  fields: [
    { name: 'ssid', label: 'Network name', input: 'text', required: true },
    {
      name: 'security',
      label: 'Security',
      input: 'choice',
      options: [
        { value: 'WPA', label: 'WPA' },
        { value: 'WEP', label: 'WEP' },
        { value: 'nopass', label: 'None' },
      ],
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
  encode: (values) => {
    const secured = values.security !== 'nopass';

    return [
      `WIFI:T:${values.security};S:${wifiText(values.ssid)};`,
      secured ? `P:${wifiText(values.password)};` : '',
      values.hidden ? 'H:true;' : '',
      ';',
    ].join('');
  },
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

  // vCard 3.0, the version readers agree on. The address goes in the
  // street component whole: it's free-form here, and readers show the
  // components joined.
  encode: (values) => {
    const first = cardText(values.firstName);
    const last = cardText(values.lastName);
    const address = cardText(values.address);

    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${last};${first}`,
      `FN:${[first, last].filter(Boolean).join(' ')}`,
      ...cardLine('ORG', values.organization),
      ...cardLine('TITLE', values.title),
      ...cardLine('TEL', values.phone),
      ...cardLine('EMAIL', values.email),
      ...cardLine('URL', values.website),
      ...(address ? [`ADR:;;${address};;;;`] : []),
      ...cardLine('NOTE', values.note),
      'END:VCARD',
    ].join('\n');
  },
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
  encode: (values) =>
    `mailto:${values.to.trim()}${query({
      subject: values.subject,
      body: values.body,
    })}`,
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
  encode: (values) =>
    [
      `SMSTO:${dialed(values.number)}`,
      ...(values.body ? [values.body] : []),
    ].join(':'),
});

const tel = defineForm({
  fields: [
    { name: 'number', label: 'Phone number', input: 'tel', required: true },
  ],
  encode: (values) => `tel:${dialed(values.number)}`,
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
      name: 'query',
      label: 'Place name',
      input: 'text',
      capitalize: 'words',
    },
  ],
  encode: (values) =>
    `geo:${values.latitude.trim()},${values.longitude.trim()}${query({
      q: values.query,
    })}`,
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

  // Times are written in UTC, so the event lands at the same moment
  // whatever time zone it's scanned in.
  encode: (values) => {
    const start = utcStamp(values.start);
    const end = utcStamp(values.end);

    return [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      ...cardLine('SUMMARY', values.summary),
      ...(start ? [`DTSTART:${start}`] : []),
      ...(end ? [`DTEND:${end}`] : []),
      ...cardLine('LOCATION', values.location),
      ...cardLine('DESCRIPTION', values.description),
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\n');
  },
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
 * Spell the text of a code of the given kind from its form's values.
 * Fields missing from `values` count as blank.
 */
export const encodeForm = (kind: CodeKind, values: FormValues): string =>
  CODE_FORMS[kind].encode({ ...emptyValues(kind), ...values });
