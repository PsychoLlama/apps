import { createRouter, memoryHistory, useParams } from '@solidjs/router';
import { render, screen } from '@solidjs/testing-library';
import userEvent from '@testing-library/user-event';
import { createTestController } from '@lib/effects/testing';
import { Text } from '@lib/ui';
import { generatePuzzle, type Difficulty } from '../../engine';
import { squaresOf } from '../../game/game';
import {
  deleteUnfinished,
  findUnfinished,
  readUnfinishedDifficulties,
  type SavedGame,
} from '../../saves/games-db';
import { Actions } from '../actions';
import { $difficulty, $pickDifficulty } from '../difficulty';
import * as css from '../actions.css';

vi.mock('../../saves/games-db');

const PUZZLE = generatePuzzle({ difficulty: 'hard', seed: 'saved' });

/** An unfinished hard game, with or without a move in it. */
const savedGame = (moved: boolean): SavedGame => ({
  id: 1,
  status: 'playing',
  puzzle: PUZZLE,
  squares: squaresOf(PUZZLE),
  moves: moved ? [[{ index: 0, digit: undefined, notes: [] }]] : [],
  hints: [],
  elapsed: 0,
  startedAt: 0,
  updatedAt: 0,
});

/** Stands in for the game page. */
const PlayedDifficulty = () => {
  const params = useParams<{ difficulty: string }>();
  return (
    <Text as="p" selectable={false}>
      Playing {params.difficulty}
    </Text>
  );
};

const mount = async () => {
  const effects = createTestController();
  const picked = await effects.use($difficulty);
  const pickDifficulty = effects.use($pickDifficulty);
  const Effects = effects.createRenderContext();
  const Router = createRouter({
    routes: [
      { path: '/', component: Actions },
      {
        path: '/play/:difficulty',
        component: PlayedDifficulty,
      },
    ],
    history: memoryHistory('/'),
  });

  const { unmount } = render(() => (
    <Router>{(page) => <Effects>{page.children}</Effects>}</Router>
  ));

  return {
    pick: async (difficulty: Difficulty) => {
      await pickDifficulty(difficulty);
      await vi.waitFor(() => expect(picked()).toBe(difficulty));
    },
    [Symbol.asyncDispose]: async () => {
      unmount();
      await effects[Symbol.asyncDispose]();
    },
  };
};

const press = (testId: string) => userEvent.click(screen.getByTestId(testId));

beforeEach(() => {
  vi.resetAllMocks();

  // jsdom's `<dialog>` cannot open as a modal.
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  vi.mocked(readUnfinishedDifficulties).mockResolvedValue(new Set());
});

describe('new game', () => {
  it('goes straight to a game when there is none to lose', async () => {
    await using view = await mount();
    await view.pick('hard');

    await press('new-game');

    expect(await screen.findByText('Playing hard')).toBeVisible();
  });

  it('replaces a game without moves unasked', async () => {
    vi.mocked(findUnfinished).mockResolvedValue(savedGame(false));
    await using view = await mount();
    await view.pick('hard');

    await press('new-game');

    expect(await screen.findByText('Playing hard')).toBeVisible();
    expect(deleteUnfinished).toHaveBeenCalledWith('hard');
  });

  it('asks before replacing a game with moves', async () => {
    vi.mocked(findUnfinished).mockResolvedValue(savedGame(true));
    await using view = await mount();
    await view.pick('hard');

    await press('new-game');
    const confirm = await screen.findByTestId('replace-game-action');
    expect(deleteUnfinished).not.toHaveBeenCalled();

    await userEvent.click(confirm);
    expect(await screen.findByText('Playing hard')).toBeVisible();
    expect(deleteUnfinished).toHaveBeenCalledWith('hard');
  });
});

describe('resume', () => {
  it('shows for difficulties with an unfinished game', async () => {
    vi.mocked(readUnfinishedDifficulties).mockResolvedValue(new Set(['hard']));
    await using view = await mount();

    const resume = screen.getByTestId('resume');
    expect(resume).not.toHaveClass(css.resumable);

    await view.pick('hard');
    await vi.waitFor(() => expect(resume).toHaveClass(css.resumable));
    expect(resume).toHaveAttribute('href', '/play/hard');

    await view.pick('easy');
    await vi.waitFor(() => expect(resume).not.toHaveClass(css.resumable));
    expect(resume).toHaveAttribute('href', '/play/easy');
  });
});
