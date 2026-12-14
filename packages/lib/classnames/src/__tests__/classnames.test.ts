import { clx } from '../classnames';

describe('clx', () => {
  it('joins class names with a space', () => {
    expect(clx('one', 'two', 'three')).toBe('one two three');
  });

  it('returns the only class name it was given', () => {
    expect(clx('one')).toBe('one');
  });

  it('skips falsy values', () => {
    expect(clx('one', false, 0, null, undefined, '', 'two')).toBe('one two');
  });

  it('drops a zero-length guard instead of rendering it', () => {
    const items: string[] = [];

    expect(clx('list', items.length && 'list--filled')).toBe('list');
  });

  it('never emits a leading, trailing, or doubled separator', () => {
    expect(clx(false, 'one', undefined, 'two', null)).toBe('one two');
  });

  it('returns an empty string when everything is falsy', () => {
    expect(clx(false, 0, null, undefined, '')).toBe('');
  });

  it('preserves duplicate class names', () => {
    expect(clx('one', 'one')).toBe('one one');
  });

  it('preserves the order it was given', () => {
    expect(clx('base', ['size'], 'override')).toBe('base size override');
  });

  describe('arrays', () => {
    it('flattens a list of class names', () => {
      expect(clx(['one', 'two'], 'three')).toBe('one two three');
    });

    it('skips falsy values inside the list', () => {
      expect(clx(['one', false, 0, null, undefined, '', 'two'])).toBe(
        'one two',
      );
    });

    it('ignores an empty list', () => {
      expect(clx([], 'one')).toBe('one');
    });

    it('flattens nested lists', () => {
      expect(clx(['one', ['two', ['three']]], 'four')).toBe(
        'one two three four',
      );
    });

    it('flattens maps inside a list', () => {
      expect(clx(['one', { two: true, three: false }])).toBe('one two');
    });
  });

  describe('maps', () => {
    it('keeps the names whose value is truthy', () => {
      expect(clx({ one: true, two: false, three: undefined }, 'four')).toBe(
        'one four',
      );
    });

    it('keeps a key holding several names as written', () => {
      expect(clx({ 'one two': true })).toBe('one two');
    });

    it('ignores an empty map', () => {
      expect(clx({}, 'one')).toBe('one');
    });
  });

  describe('non-string values', () => {
    it('skips true', () => {
      expect(clx('one', true, [true])).toBe('one');
    });

    it('renders non-zero numbers', () => {
      expect(clx('one', 2)).toBe('one 2');
    });
  });
});
