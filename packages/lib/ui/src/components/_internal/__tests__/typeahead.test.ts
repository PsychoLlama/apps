import { createRoot } from 'solid-js';
import { createTypeahead } from '../typeahead';

const setup = () =>
  createRoot((dispose) => ({ ...createTypeahead(), dispose }));

describe('createTypeahead', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('collects keys into one search', () => {
    const typeahead = setup();

    expect(typeahead.active()).toBe(false);
    expect(typeahead.push('a')).toBe('a');
    expect(typeahead.push('b')).toBe('ab');
    expect(typeahead.active()).toBe(true);
  });

  it('lapses a second after the last key', () => {
    const typeahead = setup();

    typeahead.push('a');
    vi.advanceTimersByTime(900);
    typeahead.push('b');
    vi.advanceTimersByTime(900);
    expect(typeahead.active()).toBe(true);

    vi.advanceTimersByTime(100);
    expect(typeahead.active()).toBe(false);
    expect(typeahead.push('c')).toBe('c');
  });

  it('drops its timer with its owner', () => {
    const typeahead = setup();

    typeahead.push('a');
    typeahead.dispose();

    expect(vi.getTimerCount()).toBe(0);
  });
});
