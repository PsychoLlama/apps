/** Unit tests for telling a link from a note. */

import { linkOf } from '../link';

describe('linkOf', () => {
  it('finds a web address that is the whole body', () => {
    expect(linkOf('https://example.com/a?b=c')).toBe(
      'https://example.com/a?b=c',
    );
    expect(linkOf('http://example.com')).toBe('http://example.com/');
  });

  it('refuses anything that is not only a web address', () => {
    expect(linkOf('see https://example.com')).toBeNull();
    expect(linkOf('just a note')).toBeNull();
    expect(linkOf('javascript:alert(1)')).toBeNull();
    expect(linkOf('data:text/html,hi')).toBeNull();
  });
});
