import { createEffect, type Component } from 'solid-js';
import { useNavigate, useParams } from '@solidjs/router';
import { useAction } from '@lib/effects/solid';
import { Frame, FrameBody } from '@kit/shell';
import { SudokuHeader } from '../../layout/sudoku-header';
import { DIFFICULTIES } from '../engine';
import { GameView } from './game-view';
import { $openGame } from './open-game';

/**
 * A game at `/play/:difficulty`. Starts a new one each time it opens,
 * until games are saved.
 *
 * Served from one prerendered shell for every difficulty, so the first
 * paint is a blank board. See `docs/dynamic-prerendered-shells.md`.
 */
export const GamePage: Component = () => {
  const params = useParams<{ difficulty: string }>();
  const navigate = useNavigate();
  const [openGame] = useAction($openGame);

  /** The difficulty in the URL, if it's a real one. */
  const difficulty = () =>
    DIFFICULTIES.find((known) => known === params.difficulty);

  // Effects don't run while prerendering, when there's no difficulty yet.
  createEffect(difficulty, (known) => {
    if (known) openGame(known);
    else navigate('/', { replace: true });
  });

  return (
    <Frame>
      <SudokuHeader trail={[{ label: 'Game' }]} />

      <FrameBody>
        <GameView difficulty={difficulty()} />
      </FrameBody>
    </Frame>
  );
};
