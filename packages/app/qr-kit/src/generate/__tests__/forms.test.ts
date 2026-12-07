import { CODE_KINDS, emptyValues, formContent, visibleFields } from '../forms';

describe('forms', () => {
  describe('formContent', () => {
    it('hands a link over as typed', () => {
      expect(formContent('url', { url: 'example.com/menu' })).toEqual({
        kind: 'url',
        url: 'example.com/menu',
      });
    });

    it('hands text over as typed', () => {
      expect(formContent('text', { text: ' Locker 14\n' })).toEqual({
        kind: 'text',
        text: ' Locker 14\n',
      });
    });

    it('counts fields it was not given as blank', () => {
      expect(formContent('email', { to: 'ada@example.com' })).toEqual({
        kind: 'email',
        to: 'ada@example.com',
        subject: '',
        body: '',
      });
    });

    it('starts a network on the first kind of security', () => {
      expect(formContent('wifi', { ssid: 'Cafe', password: 'pw' })).toEqual({
        kind: 'wifi',
        ssid: 'Cafe',
        security: 'WPA',
        password: 'pw',
        hidden: false,
      });
    });

    it('reads a toggle as a boolean', () => {
      expect(
        formContent('wifi', { ssid: 'Attic', hidden: 'true' }),
      ).toMatchObject({ hidden: true });
    });

    it('names every field of a contact', () => {
      expect(
        formContent('contact', { firstName: 'Ada', lastName: 'Lovelace' }),
      ).toEqual({
        kind: 'contact',
        firstName: 'Ada',
        lastName: 'Lovelace',
        phone: '',
        email: '',
        organization: '',
        title: '',
        website: '',
        address: '',
        note: '',
      });
    });

    it('reads a coordinate as numbers', () => {
      expect(
        formContent('geo', { latitude: '40.6892', longitude: '-74.0445' }),
      ).toEqual({
        kind: 'geo',
        latitude: 40.6892,
        longitude: -74.0445,
        place: '',
      });
    });

    it("reads an event's times as moments in the local time zone", () => {
      expect(
        formContent('calendar', {
          summary: 'Launch',
          start: '2026-12-07T15:00',
          end: '2026-12-07T17:30',
        }),
      ).toMatchObject({
        start: new Date(2026, 11, 7, 15, 0).getTime(),
        end: new Date(2026, 11, 7, 17, 30).getTime(),
      });
    });

    it('leaves out an end that was not given', () => {
      expect(
        formContent('calendar', {
          summary: 'Lunch',
          start: '2026-12-07T12:00',
        }),
      ).toMatchObject({ end: undefined });
    });
  });

  describe('visibleFields', () => {
    const names = (security: string) =>
      visibleFields('wifi', { ...emptyValues('wifi'), security }).map(
        (field) => field.name,
      );

    it('asks for a password while the network has one', () => {
      expect(names('WPA')).toContain('password');
    });

    it('drops the password from an open network', () => {
      expect(names('nopass')).not.toContain('password');
    });
  });

  describe('emptyValues', () => {
    it.each(CODE_KINDS)('starts every %s field as a string', (kind) => {
      const values = Object.values(emptyValues(kind));

      expect(values.length).toBeGreaterThan(0);
      expect(values.every((value) => typeof value === 'string')).toBe(true);
    });

    it('starts a choice on its first answer', () => {
      expect(emptyValues('wifi').security).toBe('WPA');
    });
  });
});
