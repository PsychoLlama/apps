import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $copied, $copyMarked } from '../copied';

describe('$copied', () => {
  it('starts with nothing copied', async () => {
    await using effects = createTestController();

    expect(effects.run($copied)()).toBeNull();
  });

  it('holds the item that was copied until it is done saying so', async () => {
    await using effects = createTestController();
    const copied = effects.run($copied);
    const copyMarked = effects.run($copyMarked);

    copyMarked('note', true);
    flush();
    expect(copied()).toBe('note');

    copyMarked('note', false);
    flush();
    expect(copied()).toBeNull();
  });

  it('keeps the latest copy when an earlier one runs out', async () => {
    await using effects = createTestController();
    const copied = effects.run($copied);
    const copyMarked = effects.run($copyMarked);

    copyMarked('first', true);
    flush();

    // Solid applies both at once, so the end can't go by what's showing.
    copyMarked('second', true);
    copyMarked('first', false);

    flush();
    expect(copied()).toBe('second');
  });
});
