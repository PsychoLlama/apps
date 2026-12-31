import { createTestController } from '@lib/effects/testing';
import {
  $matchingDigits,
  $noteCleanup,
  $remainingCounts,
  $setMatchingDigits,
  $setNoteCleanup,
  $setRemainingCounts,
} from '../assists';

// Overrides live in OPFS, which outlives a test.
afterEach(async () => {
  const root = await navigator.storage.getDirectory();
  await root.removeEntry('config', { recursive: true }).catch(() => {});
});

describe.each([
  ['matching digits', $matchingDigits, $setMatchingDigits],
  ['remaining counts', $remainingCounts, $setRemainingCounts],
  ['note cleanup', $noteCleanup, $setNoteCleanup],
])('%s', (_name, $assist, $setAssist) => {
  it('is on until switched off, and stays off', async () => {
    {
      await using visit = createTestController();
      const assist = await visit.use($assist);
      expect(assist()).toEqual({ enabled: true });

      await visit.use($setAssist)(false);
      await vi.waitFor(() => expect(assist()).toEqual({ enabled: false }));
    }

    await using nextVisit = createTestController();
    const assist = await nextVisit.use($assist);
    expect(assist()).toEqual({ enabled: false });
  });
});
