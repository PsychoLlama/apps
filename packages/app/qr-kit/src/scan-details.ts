/**
 * Turns a scan's typed payload into what the app shows of it: the
 * label/value rows the result page lists, and the one line the history
 * shows. Every kind of code reads as the same description list; the
 * row's `type` says how its value links.
 */

import type { Payload, PayloadKind, Timestamp } from '@crate/qr-code';

/** How a row's value resolves to a link. `text` and `geo` never link. */
export type DetailType = 'text' | 'link' | 'email' | 'phone' | 'sms' | 'geo';

/** A label/value row, e.g. `{ type: 'text', label: 'Network', … }`. */
export interface ValueDetail {
  type: DetailType;

  /** Field name, e.g. `'Password'`. */
  label: string;

  /** The field's value. */
  value: string;
}

/** A timestamp row, kept as a raw epoch for `Intl` to format. */
export interface DateTimeDetail extends Timestamp {
  type: 'dateTime';

  /** Field name, e.g. `'Starts'`. */
  label: string;
}

/** One row of a scan's details. */
export type Detail = ValueDetail | DateTimeDetail;

/** The heading for each kind of payload. */
export const KIND_LABELS: Record<PayloadKind, string> = {
  wifi: 'Wi-Fi',
  url: 'Link',
  email: 'Email',
  sms: 'SMS',
  geo: 'Location',
  tel: 'Phone',
  calendar: 'Event',
  contact: 'Contact',
  isbn: 'ISBN',
  vin: 'VIN',
  product: 'Product',
  text: 'Text',
};

// A row, or nothing when the field is absent.
const row = (
  label: string,
  value: string | undefined,
  type: DetailType = 'text',
): Detail[] => (value === undefined ? [] : [{ type, label, value }]);

// One row per value, all under the same label.
const rows = (
  label: string,
  values: readonly string[],
  type: DetailType = 'text',
): Detail[] => values.map((value) => ({ type, label, value }));

const time = (label: string, timestamp: Timestamp | undefined): Detail[] =>
  timestamp === undefined ? [] : [{ type: 'dateTime', label, ...timestamp }];

/**
 * The rows to list for a payload, in reading order. Empty for opaque
 * text, where the raw scan is the whole story.
 */
export const detailsFor = (payload: Payload): Detail[] => {
  switch (payload.kind) {
    case 'wifi':
      return [
        ...row('Network', payload.ssid),
        ...row('Security', payload.security),
        ...row('Password', payload.password),
        ...row('Hidden', payload.hidden ? 'Yes' : undefined),
        ...row('Identity', payload.identity),
        ...row('Anonymous identity', payload.anonymousIdentity),
        ...row('EAP method', payload.eapMethod),
        ...row('Phase 2 method', payload.phase2Method),
      ];
    case 'url':
      return [
        ...row('URL', payload.url, 'link'),
        ...row('Title', payload.title),
      ];
    case 'email':
      return [
        ...rows('To', payload.to, 'email'),
        ...rows('Cc', payload.cc, 'email'),
        ...rows('Bcc', payload.bcc, 'email'),
        ...row('Subject', payload.subject),
        ...row('Body', payload.body),
      ];
    case 'sms':
      return [
        ...rows('Number', payload.numbers, 'sms'),
        ...row('Subject', payload.subject),
        ...row('Message', payload.body),
      ];
    case 'geo':
      return [
        ...row('Latitude', String(payload.latitude), 'geo'),
        ...row('Longitude', String(payload.longitude), 'geo'),
        ...row(
          'Altitude',
          payload.altitude === undefined ? undefined : `${payload.altitude} m`,
        ),
        ...row('Query', payload.query),
      ];
    case 'tel':
      return [
        ...row('Phone', payload.number, 'phone'),
        ...row('Title', payload.title),
      ];
    case 'calendar':
      return [
        ...row('Summary', payload.summary),
        ...time('Starts', payload.start),
        ...time('Ends', payload.end),
        ...row('Location', payload.location),
        ...row('Organizer', payload.organizer, 'email'),
        ...rows('Attendee', payload.attendees, 'email'),
        ...row('Description', payload.description),
      ];
    case 'contact':
      return [
        ...rows('Name', payload.names),
        ...rows('Nickname', payload.nicknames),
        ...row('Title', payload.title),
        ...row('Organization', payload.organization),
        ...rows('Phone', payload.phones, 'phone'),
        ...rows('Email', payload.emails, 'email'),
        ...rows('Address', payload.addresses),
        ...rows('URL', payload.urls, 'link'),
        ...row('Birthday', payload.birthday),
        ...row('Note', payload.note),
      ];
    case 'isbn':
      return row('ISBN', payload.isbn);
    case 'vin':
      return [
        ...row('VIN', payload.vin),
        ...row('Country', payload.country),
        ...row(
          'Model year',
          payload.modelYear === undefined
            ? undefined
            : String(payload.modelYear),
        ),
      ];
    case 'product':
      return row('Product ID', payload.productId);
    case 'text':
      return [];
  }
};

// The first candidate with anything in it.
const firstOf = (...candidates: (string | undefined)[]): string | undefined =>
  candidates.find((candidate) => candidate?.trim());

// What names a payload, or nothing when the code left all of that out.
const nameOf = (payload: Payload): string | undefined => {
  switch (payload.kind) {
    case 'wifi':
      return payload.ssid;
    case 'url':
      return firstOf(payload.title, payload.url);
    case 'email':
      return firstOf(payload.to.join(', '), payload.subject);
    case 'sms':
      return payload.numbers.join(', ');
    case 'geo':
      return firstOf(
        payload.query,
        `${payload.latitude}, ${payload.longitude}`,
      );
    case 'tel':
      return firstOf(payload.title, payload.number);
    case 'calendar':
      return firstOf(payload.summary, payload.location);
    case 'contact':
      return firstOf(
        payload.names[0],
        payload.organization,
        payload.emails[0],
        payload.phones[0],
      );
    case 'isbn':
      return payload.isbn;
    case 'vin':
      return payload.vin;
    case 'product':
      return payload.productId;
    case 'text':
      return undefined;
  }
};

/**
 * One line that names a scan, for a list: a network's name, a contact's
 * name, a link's address. Never a secret such as a Wi-Fi password, which
 * stays on the result page. Falls back to the raw text when the payload
 * has nothing to name it by.
 */
export const summaryFor = (scan: { text: string; payload: Payload }): string =>
  firstOf(nameOf(scan.payload)) ?? scan.text;
