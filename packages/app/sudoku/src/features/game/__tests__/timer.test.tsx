import { flush } from 'solid-js';
import { render, screen } from '@solidjs/testing-library';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle } from '../../engine';
import { $clock } from '../clock';
import { $digitEntered, $gameOpened } from '../game';
import { formatTime } from '../format-time';
import { Timer } from '../timer';
import { freshGame } from './fixtures';

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'timer' });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Timer', () => {
  it('shows the time once a game opens, until it is solved', async () => {
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Timer difficulty="beginner" />
      </Effects>
    ));
    const pass = (time: number) => {
      vi.advanceTimersByTime(time);
      flush();
    };
    expect(screen.queryByRole('timer')).toBeNull();

    effects.use($clock).restart(59_000);
    effects.use($gameOpened)(freshGame(PUZZLE));
    pass(2000);
    expect(screen.getByRole('timer')).toHaveTextContent('1:01');

    const enter = effects.use($digitEntered);
    PUZZLE.solution.forEach((digit, index) => enter(index, digit));
    flush();
    pass(5000);
    expect(screen.getByRole('timer')).toHaveTextContent('1:01');

    unmount();
  });
});

describe('formatTime', () => {
  it('shows hours only when there are some', () => {
    expect(formatTime(7)).toBe('0:07');
    expect(formatTime(754)).toBe('12:34');
    expect(formatTime(3723)).toBe('1:02:03');
  });
});
