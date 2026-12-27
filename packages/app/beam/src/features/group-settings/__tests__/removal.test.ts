import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $removal, $removalAsked } from '../removal';

describe('$removal', () => {
  it('starts with nothing asked', async () => {
    await using effects = createTestController();

    expect(effects.use($removal)()).toBeNull();
  });

  it('holds the device asked about until the question is put away', async () => {
    await using effects = createTestController();
    const removal = effects.use($removal);
    const removalAsked = effects.use($removalAsked);

    removalAsked('phone');
    flush();
    expect(removal()).toBe('phone');

    removalAsked(null);
    flush();
    expect(removal()).toBeNull();
  });
});
