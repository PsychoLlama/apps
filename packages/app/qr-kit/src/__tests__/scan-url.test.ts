import { readResult, readSource, resultHref } from '../scan-url';

// What the browser hands back as `location.hash` for an address.
const hashOf = (href: string): string => new URL(href, 'https://qr.test').hash;

describe('scan-url', () => {
  describe('resultHref', () => {
    it('puts the scan in the fragment, never the query string', () => {
      const url = new URL(
        resultHref({ text: 'WIFI:S:home;P:secret;;', format: 'QR_CODE' }),
        'https://qr.test',
      );

      expect(url.pathname).toBe('/result');
      expect(url.search).toBe('');
      expect(url.hash).not.toBe('');
    });

    it('leaves out the default format', () => {
      expect(resultHref({ text: 'hi', format: 'QR_CODE' })).toBe(
        '/result#text=hi',
      );
    });

    it('names any other format', () => {
      expect(resultHref({ text: '9780306406157', format: 'EAN_13' })).toBe(
        '/result#text=9780306406157&format=EAN_13',
      );
    });

    it('names the page it was reached from in the query string', () => {
      expect(resultHref({ text: 'hi', format: 'QR_CODE' }, 'history')).toBe(
        '/result?from=history#text=hi',
      );
    });
  });

  describe('readSource', () => {
    it.each(['scan', 'history', 'generate'] as const)('reads %s', (source) => {
      const url = new URL(
        resultHref({ text: 'hi', format: 'QR_CODE' }, source),
        'https://qr.test',
      );

      expect(readSource(url.search)).toBe(source);
    });

    it('is null when no source is named', () => {
      expect(readSource('')).toBeNull();
    });

    it('is null for a source it does not know', () => {
      expect(readSource('?from=elsewhere')).toBeNull();
    });
  });

  describe('readResult', () => {
    it.each([
      { what: 'plain text', text: 'Locker 14' },
      {
        what: 'a URL with its own query and fragment',
        text: 'https://a.test/p?q=1&r=2#top',
      },
      { what: 'line breaks', text: 'BEGIN:VCARD\nFN:Ada Lovelace\nEND:VCARD' },
      { what: 'reserved characters', text: 'a+b=c&d#e%f' },
      { what: 'non-ASCII text', text: 'café ☕ 日本語' },
    ])('reads back $what unchanged', ({ text }) => {
      const scan = { text, format: 'QR_CODE' };

      expect(readResult(hashOf(resultHref(scan)))).toEqual(scan);
    });

    it('reads back a non-default format', () => {
      const scan = { text: '9780306406157', format: 'EAN_13' };

      expect(readResult(hashOf(resultHref(scan)))).toEqual(scan);
    });

    it('assumes a QR code when no format is named', () => {
      expect(readResult('#text=hi')).toEqual({ text: 'hi', format: 'QR_CODE' });
    });

    it('accepts the fragment without its hash mark', () => {
      expect(readResult('text=hi')).toEqual({ text: 'hi', format: 'QR_CODE' });
    });

    it('is null when the fragment names no scan', () => {
      expect(readResult('')).toBeNull();
      expect(readResult('#')).toBeNull();
      expect(readResult('#text=')).toBeNull();
      expect(readResult('#format=EAN_13')).toBeNull();
    });
  });
});
