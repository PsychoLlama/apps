import {
  decodeEvent,
  eventsUrl,
  ProtocolError,
  readAddress,
} from '../protocol';

describe('address', () => {
  it('reads a port and token from a fragment', () => {
    expect(readAddress('#port=41234&token=a%2Bb%2Fc%3D%26d')).toEqual({
      port: 41_234,
      token: 'a+b/c=&d',
    });
  });

  it.each([
    '',
    '#heading',
    '#port=8080',
    '#token=abc',
    '#port=0&token=abc',
    '#port=65536&token=abc',
    '#port=80@example.com&token=abc',
  ])('rejects %j', (hash) => {
    expect(readAddress(hash)).toBeNull();
  });

  it('only ever points at loopback', () => {
    const url = new URL(eventsUrl({ port: 8080, token: '@example.com/' }));

    expect(url.origin).toBe('http://127.0.0.1:8080');
    expect(url.searchParams.get('token')).toBe('@example.com/');
  });
});

describe('decodeEvent', () => {
  it('decodes a document, dropping fields it does not know', () => {
    const body = JSON.stringify({ name: 'a.md', text: '# Hi\n', extra: 1 });

    expect(decodeEvent('document', body)).toEqual({
      type: 'document',
      data: { name: 'a.md', text: '# Hi\n' },
    });
  });

  it.each(['', 'null', '{}', '{"name":"a.md"}', '{"name":1,"text":""}'])(
    'rejects a document of %j',
    (body) => {
      expect(() => decodeEvent('document', body)).toThrow(ProtocolError);
    },
  );
});
