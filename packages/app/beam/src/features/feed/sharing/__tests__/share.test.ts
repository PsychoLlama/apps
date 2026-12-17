/** Unit tests for what can be shared. */

import { ITEM_MAX_LENGTH, normalizeBody } from '../share';

describe('normalizeBody', () => {
  it('trims what surrounds the body, and keeps what is inside it', () => {
    expect(normalizeBody('  two\nlines  ')).toBe('two\nlines');
  });

  it('refuses nothing, and too much', () => {
    expect(normalizeBody('   ')).toBeNull();
    expect(normalizeBody('x'.repeat(ITEM_MAX_LENGTH))).not.toBeNull();
    expect(normalizeBody('x'.repeat(ITEM_MAX_LENGTH + 1))).toBeNull();
  });
});
