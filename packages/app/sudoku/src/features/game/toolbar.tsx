import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex } from '@lib/ui';
import IconHint from 'virtual:icons/mdi/lightbulb';
import IconNotes from 'virtual:icons/mdi/pencil';
import IconReset from 'virtual:icons/mdi/refresh';
import IconUndo from 'virtual:icons/mdi/undo';
import { $game, $gameReset, $moveUndone, hintFor } from './game';
import { $notesMode, $notesModeToggled } from './notes-mode';
import { $squareSelected } from './selection';
import { $takeHint } from './take-hint';
import { Tool } from './tool';
import * as css from './toolbar.css';

/** What acts on the whole game: reset, hint, notes mode, and undo. */
export const Toolbar: Component = () => {
  const notesMode = useValue($notesMode);
  const game = useValue($game);
  const [toggleNotesMode] = useAction($notesModeToggled);
  const [reset] = useAction($gameReset);
  const [undo] = useAction($moveUndone);
  const [takeHint] = useAction($takeHint);
  const [selectSquare] = useAction($squareSelected);

  /**
   * Selects a square with the wrong digit, or else the next one that can
   * be filled in. The player works out the digit.
   */
  const showHint = () => {
    const hint = hintFor(game());
    if (!hint) return;

    takeHint(hint.kind === 'mistakes' ? 'validate' : 'single');
    selectSquare(
      hint.kind === 'mistakes' ? hint.squares[0] : hint.placement.square,
    );
  };

  return (
    <Flex as="div" role="toolbar" aria-label="Game" class={css.toolbar}>
      <Tool testId="reset" label="Reset" onPress={() => reset()}>
        <IconReset width="20" height="20" aria-hidden="true" />
      </Tool>

      <Tool testId="hint" label="Hint" onPress={showHint}>
        <IconHint width="20" height="20" aria-hidden="true" />
      </Tool>

      <Tool
        testId="notes"
        label="Notes"
        active={notesMode()}
        onPress={() => toggleNotesMode()}
      >
        <IconNotes width="20" height="20" aria-hidden="true" />
      </Tool>

      <Tool testId="undo" label="Undo" onPress={() => undo()}>
        <IconUndo width="20" height="20" aria-hidden="true" />
      </Tool>
    </Flex>
  );
};
