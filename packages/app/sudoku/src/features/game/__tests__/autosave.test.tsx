import { flush } from 'solid-js';
import { render } from '@solidjs/testing-library';
import { createTestController } from '@lib/effects/testing';
import { generatePuzzle } from '../../engine';
import { saveProgress } from '../../saves/games-db';
import { Autosave } from '../autosave';
import { $digitEntered, $game, $gameOpened } from '../game';
import { freshGame } from './fixtures';

vi.mock('../../saves/games-db');

const PUZZLE = generatePuzzle({ difficulty: 'beginner', seed: 'autosave' });
const OPEN = [...PUZZLE.givens.keys()].filter(
  (index) => PUZZLE.givens[index] === 0,
);
const [FIRST] = OPEN;

const mount = () => {
  const effects = createTestController();
  const Effects = effects.createRenderContext();
  const { unmount } = render(() => (
    <Effects>
      <Autosave />
    </Effects>
  ));

  return {
    effects,
    unmount,
    open: effects.use($gameOpened),
    enter: effects.use($digitEntered),
    [Symbol.asyncDispose]: async () => {
      unmount();
      await effects[Symbol.asyncDispose]();
    },
  };
};

const lastSave = () => vi.mocked(saveProgress).mock.lastCall;

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Autosave', () => {
  it('has nothing to save before a game opens', async () => {
    await using view = mount();
    view.effects.use($game);
    flush();

    expect(saveProgress).not.toHaveBeenCalled();
  });

  it('saves after a move', async () => {
    await using view = mount();
    view.open(freshGame(PUZZLE));
    flush();

    view.enter(FIRST, 5);
    flush();

    const [id, progress, solved] = lastSave() ?? [];
    expect(id).toBe(1);
    expect(progress?.squares[FIRST].digit).toBe(5);
    expect(progress?.moves).toHaveLength(1);
    expect(progress?.elapsed).toBeTypeOf('number');
    expect(solved).toBe(false);

    // What the database does with it.
    expect(() => structuredClone(progress)).not.toThrow();
  });

  it('says when the game is solved', async () => {
    await using view = mount();
    view.open(freshGame(PUZZLE));

    for (const index of OPEN) view.enter(index, PUZZLE.solution[index]);
    flush();

    expect(lastSave()?.[2]).toBe(true);
  });

  it('saves now and then while nothing happens', async () => {
    vi.useFakeTimers();
    await using view = mount();
    view.open(freshGame(PUZZLE));
    flush();
    vi.mocked(saveProgress).mockClear();

    vi.advanceTimersByTime(10_000);

    expect(saveProgress).toHaveBeenCalledOnce();
    expect(lastSave()?.[1].elapsed).toBe(10_000);
  });

  it('saves when the page is hidden', async () => {
    await using view = mount();
    view.open(freshGame(PUZZLE));
    flush();
    vi.mocked(saveProgress).mockClear();

    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));

    expect(saveProgress).toHaveBeenCalledOnce();
  });

  it('saves when the page is left', async () => {
    const view = mount();
    view.open(freshGame(PUZZLE));
    flush();
    vi.mocked(saveProgress).mockClear();

    view.unmount();
    await view.effects[Symbol.asyncDispose]();

    expect(saveProgress).toHaveBeenCalledOnce();
    expect(lastSave()?.[0]).toBe(1);
  });

  it('leaves a game that was never recorded alone', async () => {
    await using view = mount();
    view.effects.use($game);
    view.open({ ...freshGame(PUZZLE), id: undefined });
    view.enter(FIRST, 5);
    flush();

    expect(saveProgress).not.toHaveBeenCalled();
  });
});
