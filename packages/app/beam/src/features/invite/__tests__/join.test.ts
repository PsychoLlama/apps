import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $joinFailed, $joinFailure } from '../join';

describe('$joinFailure', () => {
  it('starts with no failure', async () => {
    await using effects = createTestController();

    expect(effects.use($joinFailure)()).toBeNull();
  });

  it('holds why an invitation was refused until another is tried', async () => {
    await using effects = createTestController();
    const joinFailure = effects.use($joinFailure);
    const failed = effects.use($joinFailed);

    failed('the invitation has expired');
    flush();
    expect(joinFailure()).toBe('the invitation has expired');

    failed(null);
    flush();
    expect(joinFailure()).toBeNull();
  });
});
