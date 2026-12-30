import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { defineCell, defineCommand } from '@lib/state';
import { AlertDialog, Flex } from '@lib/ui';
import IconNotes from 'virtual:icons/mdi/pencil';
import IconReset from 'virtual:icons/mdi/refresh';
import IconUndo from 'virtual:icons/mdi/undo';
import { $game, $gameReset, $moveUndone, isMarked, isSolved } from './game';
import { HintMenu } from './hint-menu';
import { $notesMode, $notesModeToggled } from './notes-mode';
import { Tool } from './tool';
import * as css from './toolbar.css';

/** Whether the "reset the board?" question is showing. */
const $resetAsked = defineCell(() => false);

/** Resetting was asked about, or the question was put away. */
const $resetAskedChanged = defineCommand(
  [$resetAsked],
  ([, write]) =>
    (asked: boolean) => {
      write(asked);
    },
);

/** What acts on the whole game: reset, hint, notes mode, and undo. */
export const Toolbar: Component = () => {
  const notesMode = useValue($notesMode);
  const [toggleNotesMode] = useAction($notesModeToggled);
  const [reset] = useAction($gameReset);
  const game = useValue($game);
  const resetAsked = useValue($resetAsked);
  const [askToReset] = useAction($resetAskedChanged);
  const [undo] = useAction($moveUndone);

  /** Whether there's anything to clear. A solved game is final. */
  const canReset = () => !isSolved(game()) && game().squares.some(isMarked);

  return (
    <Flex as="div" role="toolbar" aria-label="Game" class={css.toolbar}>
      <Tool
        testId="reset"
        label="Reset"
        disabled={!canReset()}
        onPress={() => askToReset(true)}
      >
        <IconReset width="20" height="20" aria-hidden="true" />
      </Tool>

      <HintMenu />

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

      <AlertDialog
        testId="reset-game"
        open={resetAsked()}
        onOpenChange={() => askToReset(false)}
        title="Reset the board?"
        description="Every digit and note you've entered will be cleared."
        actionText="Reset"
        color="danger"
        onAction={() => reset()}
      />
    </Flex>
  );
};
