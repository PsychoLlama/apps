import { detailsFor, summaryFor } from '../scan-details';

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

describe('summaryFor', () => {
  it('names a Wi-Fi code by its network, never its password', () => {
    const summary = summaryFor({
      text: 'WIFI:T:WPA;S:Corner Cafe;P:latte-art;;',
      payload: {
        kind: 'wifi',
        ssid: 'Corner Cafe',
        password: 'latte-art',
        hidden: false,
      },
    });

    expect(summary).toBe('Corner Cafe');
  });

  it("prefers a link's title to its address", () => {
    const url = 'https://example.com';

    expect(summaryFor({ text: url, payload: { kind: 'url', url } })).toBe(url);
    expect(
      summaryFor({ text: url, payload: { kind: 'url', url, title: 'Menu' } }),
    ).toBe('Menu');
  });

  it('names a contact by the first thing it has', () => {
    const contact = {
      kind: 'contact',
      names: [],
      nicknames: [],
      phones: ['+15550100'],
      emails: ['ada@example.com'],
      addresses: [],
      urls: [],
    } as const;

    expect(summaryFor({ text: 'raw', payload: contact })).toBe(
      'ada@example.com',
    );
    expect(
      summaryFor({ text: 'raw', payload: { ...contact, names: ['Ada'] } }),
    ).toBe('Ada');
  });

  it('shows plain text as it is', () => {
    expect(summaryFor({ text: 'Locker 14', payload: { kind: 'text' } })).toBe(
      'Locker 14',
    );
  });

  it('falls back to the text when nothing names the payload', () => {
    expect(
      summaryFor({
        text: 'BEGIN:VEVENT',
        payload: { kind: 'calendar', attendees: [] },
      }),
    ).toBe('BEGIN:VEVENT');
  });
});
