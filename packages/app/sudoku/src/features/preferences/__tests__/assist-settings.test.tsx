import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { constant, reactive, task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { AssistSettings } from '../assist-settings';
import {
  $matchingDigits,
  $noteCleanup,
  $remainingCounts,
  $setMatchingDigits,
  $setNoteCleanup,
  $setRemainingCounts,
} from '../assists';

describe('AssistSettings', () => {
  it.each([
    ['assist-matching-digits', $matchingDigits, $setMatchingDigits],
    ['assist-remaining-counts', $remainingCounts, $setRemainingCounts],
    ['assist-note-cleanup', $noteCleanup, $setNoteCleanup],
  ])('shows and saves %s', async (testId, $assist, $setAssist) => {
    const save = vi.fn<(enabled: boolean) => Promise<void>>();
    await using effects = createTestController();
    effects.replace(
      $assist,
      task(async () => reactive(() => ({ enabled: false }))),
    );
    effects.replace($setAssist, constant(save));
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <AssistSettings />
      </Effects>
    ));

    const control = screen.getByTestId(testId);
    await vi.waitFor(() => expect(control).not.toHaveAttribute('inert'));
    expect(control).not.toBeChecked();

    await userEvent.click(control);
    await vi.waitFor(() => expect(save).toHaveBeenCalledExactlyOnceWith(true));
    unmount();
  });
});
