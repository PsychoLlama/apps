import { createTestController } from '@lib/effects/testing';
import { environment, updateConfig } from '@lib/runtime-config';
import { lastDifficulty } from '../../../config';
import type { Difficulty } from '../../engine';
import {
  $difficulty,
  $pickDifficulty,
  DEFAULT_DIFFICULTY,
} from '../difficulty';

// Overrides live in OPFS, which outlives a test.
afterEach(async () => {
  const root = await navigator.storage.getDirectory();
  await root.removeEntry('config', { recursive: true }).catch(() => {});
});

describe('$difficulty', () => {
  it('remembers the pick for the next visit', async () => {
    {
      await using visit = createTestController();
      const difficulty = await visit.use($difficulty);
      expect(difficulty()).toBe(DEFAULT_DIFFICULTY);

      await visit.use($pickDifficulty)('hard');
      await vi.waitFor(() => expect(difficulty()).toBe('hard'));
    }

    await using nextVisit = createTestController();
    const difficulty = await nextVisit.use($difficulty);
    expect(difficulty()).toBe('hard');
  });

  it('falls back to the default for a difficulty it does not know', async () => {
    await updateConfig(lastDifficulty, {
      [environment]: 'retired' as Difficulty,
    });

    await using visit = createTestController();
    const difficulty = await visit.use($difficulty);
    expect(difficulty()).toBe(DEFAULT_DIFFICULTY);
  });
});
