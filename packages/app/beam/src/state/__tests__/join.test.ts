import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import { $joinFailed, $joinFailure } from '../join';

describe('$joinFailure', () => {
  it('starts with no failure', async () => {
    await using effects = createTestController();

    expect(effects.run($joinFailure)()).toBeNull();
  });

  it('holds why an invitation was refused until another is tried', async () => {
    await using effects = createTestController();
    const joinFailure = effects.run($joinFailure);
    const failed = effects.run($joinFailed);

    failed('the invitation has expired');
    flush();
    expect(joinFailure()).toBe('the invitation has expired');

    failed(null);
    flush();
    expect(joinFailure()).toBeNull();
  });
});
