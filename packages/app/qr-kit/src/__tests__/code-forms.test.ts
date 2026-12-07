import {
  CODE_KINDS,
  emptyValues,
  encodeForm,
  visibleFields,
} from '../code-forms';

describe('url', () => {
  it('keeps an address that names its scheme', () => {
    expect(encodeForm('url', { url: ' http://a.test/p?q=1 ' })).toBe(
      'http://a.test/p?q=1',
    );
  });

  it('takes an address without a scheme for a web page', () => {
    expect(encodeForm('url', { url: 'example.com/menu' })).toBe(
      'https://example.com/menu',
    );
  });

  it('does not mistake a port for a scheme', () => {
    expect(encodeForm('url', { url: 'localhost:3000' })).toBe(
      'https://localhost:3000',
    );
  });
});

describe('text', () => {
  it('is spelled exactly as typed', () => {
    expect(encodeForm('text', { text: ' Locker 14\n' })).toBe(' Locker 14\n');
  });
});

describe('wifi', () => {
  it('spells a secured network', () => {
    expect(
      encodeForm('wifi', { ssid: 'Corner Cafe', password: 'espresso' }),
    ).toBe('WIFI:T:WPA;S:Corner Cafe;P:espresso;;');
  });

  it('leaves the password out of an open network', () => {
    expect(
      encodeForm('wifi', {
        ssid: 'Guest',
        security: 'nopass',
        password: 'left over',
      }),
    ).toBe('WIFI:T:nopass;S:Guest;;');
  });

  it('marks a hidden network', () => {
    expect(
      encodeForm('wifi', { ssid: 'Attic', password: 'pw', hidden: 'true' }),
    ).toBe('WIFI:T:WPA;S:Attic;P:pw;H:true;;');
  });

  it('escapes the characters the format reserves', () => {
    expect(encodeForm('wifi', { ssid: 'a;b', password: 'c:d\\e,"f"' })).toBe(
      'WIFI:T:WPA;S:a\\;b;P:c\\:d\\\\e\\,\\"f\\";;',
    );
  });

  it('asks for a password only while the network has one', () => {
    const names = (security: string) =>
      visibleFields('wifi', { ...emptyValues('wifi'), security }).map(
        (field) => field.name,
      );

    expect(names('WPA')).toContain('password');
    expect(names('nopass')).not.toContain('password');
  });
});

describe('contact', () => {
  it('spells a full card', () => {
    expect(
      encodeForm('contact', {
        firstName: 'Ada',
        lastName: 'Lovelace',
        phone: '+1 555 0100',
        email: 'ada@example.com',
        organization: 'Analytical Engines, Ltd',
        title: 'Mathematician',
        website: 'https://example.com',
        address: '12 St James Square, London',
        note: 'Line one\nLine two',
      }),
    ).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'N:Lovelace;Ada',
        'FN:Ada Lovelace',
        'ORG:Analytical Engines\\, Ltd',
        'TITLE:Mathematician',
        'TEL:+1 555 0100',
        'EMAIL:ada@example.com',
        'URL:https://example.com',
        'ADR:;;12 St James Square\\, London;;;;',
        'NOTE:Line one\\nLine two',
        'END:VCARD',
      ].join('\n'),
    );
  });

  it('leaves out what was left blank', () => {
    expect(encodeForm('contact', { firstName: 'Ada' })).toBe(
      ['BEGIN:VCARD', 'VERSION:3.0', 'N:;Ada', 'FN:Ada', 'END:VCARD'].join(
        '\n',
      ),
    );
  });
});

describe('email', () => {
  it('spells a bare address', () => {
    expect(encodeForm('email', { to: 'ada@example.com' })).toBe(
      'mailto:ada@example.com',
    );
  });

  it('carries the subject and message', () => {
    expect(
      encodeForm('email', {
        to: 'ada@example.com',
        subject: 'Tea & notes',
        body: 'At four?',
      }),
    ).toBe(
      'mailto:ada@example.com?subject=Tea%20%26%20notes&body=At%20four%3F',
    );
  });
});

describe('sms', () => {
  it('spells a number alone', () => {
    expect(encodeForm('sms', { number: '+1 (555) 010-0100' })).toBe(
      'SMSTO:+15550100100',
    );
  });

  it('carries the message', () => {
    expect(encodeForm('sms', { number: '5550100', body: 'On my way' })).toBe(
      'SMSTO:5550100:On my way',
    );
  });
});

describe('tel', () => {
  it('spells the number as dialed', () => {
    expect(encodeForm('tel', { number: '+1 555.010.0100' })).toBe(
      'tel:+15550100100',
    );
  });
});

describe('geo', () => {
  it('spells a coordinate', () => {
    expect(
      encodeForm('geo', { latitude: '40.6892', longitude: '-74.0445' }),
    ).toBe('geo:40.6892,-74.0445');
  });

  it('carries the place name', () => {
    expect(
      encodeForm('geo', {
        latitude: '40.6892',
        longitude: '-74.0445',
        query: 'Liberty Island',
      }),
    ).toBe('geo:40.6892,-74.0445?q=Liberty%20Island');
  });
});

describe('calendar', () => {
  // The form's times are local. Their UTC spelling depends on where the
  // test runs, so it's worked out the same way here.
  const stamp = (local: string) =>
    new Date(local).toISOString().replace(/[-:]|\.\d{3}/g, '');

  it('spells an event with its times in UTC', () => {
    expect(
      encodeForm('calendar', {
        summary: 'Launch; party',
        start: '2026-12-07T15:00',
        end: '2026-12-07T17:30',
        location: 'Pier 9',
        description: 'Bring a coat',
      }),
    ).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        'SUMMARY:Launch\\; party',
        `DTSTART:${stamp('2026-12-07T15:00')}`,
        `DTEND:${stamp('2026-12-07T17:30')}`,
        'LOCATION:Pier 9',
        'DESCRIPTION:Bring a coat',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\n'),
    );
  });

  it('writes times in the compact UTC form', () => {
    expect(stamp('2026-12-07T15:00')).toMatch(/^\d{8}T\d{6}Z$/);
  });

  it('leaves out an end that was not given', () => {
    expect(
      encodeForm('calendar', { summary: 'Lunch', start: '2026-12-07T12:00' }),
    ).not.toContain('DTEND');
  });
});

describe('emptyValues', () => {
  it.each(CODE_KINDS)('starts every %s field as a string', (kind) => {
    const values = emptyValues(kind);

    expect(Object.keys(values).length).toBeGreaterThan(0);
    expect(
      Object.values(values).every((value) => typeof value === 'string'),
    ).toBe(true);
  });

  it('starts a choice on its first answer', () => {
    expect(emptyValues('wifi').security).toBe('WPA');
  });
});
