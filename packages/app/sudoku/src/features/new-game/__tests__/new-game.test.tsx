import { flush } from 'solid-js';
import { render, screen } from '@solidjs/testing-library';
import { createTestController } from '@lib/effects/testing';
import { Actions } from '../actions';
import { $difficultyPicked } from '../difficulty';

describe('new game', () => {
  it('links to a game at the difficulty picked', async () => {
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Actions resumable={false} />
      </Effects>
    ));
    expect(screen.getByTestId('new-game')).toHaveAttribute(
      'href',
      '/play/easy',
    );

    effects.use($difficultyPicked)('extreme');
    flush();

    expect(screen.getByTestId('new-game')).toHaveAttribute(
      'href',
      '/play/extreme',
    );
    unmount();
  });
});
