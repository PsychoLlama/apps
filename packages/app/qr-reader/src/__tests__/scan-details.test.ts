import { detailsFor } from '../scan-details';

describe('detailsFor', () => {
  it('lists a Wi-Fi network, skipping what the code left out', () => {
    expect(
      detailsFor({
        kind: 'wifi',
        ssid: 'home',
        security: 'WPA',
        hidden: false,
      }),
    ).toEqual([
      { type: 'text', label: 'Network', value: 'home' },
      { type: 'text', label: 'Security', value: 'WPA' },
    ]);
  });

  it('flags a hidden network', () => {
    expect(
      detailsFor({ kind: 'wifi', ssid: 'home', hidden: true }),
    ).toContainEqual({ type: 'text', label: 'Hidden', value: 'Yes' });
  });

  it('types a link so it can be opened', () => {
    expect(detailsFor({ kind: 'url', url: 'https://example.com' })).toEqual([
      { type: 'link', label: 'URL', value: 'https://example.com' },
    ]);
  });

  it('gives each recipient its own row', () => {
    expect(
      detailsFor({
        kind: 'email',
        to: ['a@example.com', 'b@example.com'],
        cc: [],
        bcc: [],
        subject: 'Hi',
      }),
    ).toEqual([
      { type: 'email', label: 'To', value: 'a@example.com' },
      { type: 'email', label: 'To', value: 'b@example.com' },
      { type: 'text', label: 'Subject', value: 'Hi' },
    ]);
  });

  it('keeps event times as raw epochs', () => {
    expect(
      detailsFor({
        kind: 'calendar',
        summary: 'Launch',
        start: { epochMillis: 1_700_000_000_000, allDay: false },
        attendees: [],
      }),
    ).toEqual([
      { type: 'text', label: 'Summary', value: 'Launch' },
      {
        type: 'dateTime',
        label: 'Starts',
        epochMillis: 1_700_000_000_000,
        allDay: false,
      },
    ]);
  });

  it('types the linkable fields of a contact', () => {
    expect(
      detailsFor({
        kind: 'contact',
        names: ['Ada Lovelace'],
        nicknames: [],
        phones: ['+15551234567'],
        emails: ['ada@example.com'],
        addresses: [],
        urls: ['https://example.com'],
      }),
    ).toEqual([
      { type: 'text', label: 'Name', value: 'Ada Lovelace' },
      { type: 'phone', label: 'Phone', value: '+15551234567' },
      { type: 'email', label: 'Email', value: 'ada@example.com' },
      { type: 'link', label: 'URL', value: 'https://example.com' },
    ]);
  });

  it('writes coordinates and altitude as text', () => {
    expect(
      detailsFor({
        kind: 'geo',
        latitude: 36.1,
        longitude: -115.2,
        altitude: 610,
      }),
    ).toEqual([
      { type: 'geo', label: 'Latitude', value: '36.1' },
      { type: 'geo', label: 'Longitude', value: '-115.2' },
      { type: 'text', label: 'Altitude', value: '610 m' },
    ]);
  });

  it('has no rows for opaque text', () => {
    expect(detailsFor({ kind: 'text' })).toEqual([]);
  });
});
