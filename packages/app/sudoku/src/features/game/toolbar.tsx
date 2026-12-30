import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex } from '@lib/ui';
import IconNotes from 'virtual:icons/mdi/pencil';
import IconReset from 'virtual:icons/mdi/refresh';
import IconUndo from 'virtual:icons/mdi/undo';
import { $gameReset, $moveUndone } from './game';
import { HintMenu } from './hint-menu';
import { $notesMode, $notesModeToggled } from './notes-mode';
import { Tool } from './tool';
import * as css from './toolbar.css';

/** What acts on the whole game: reset, hint, notes mode, and undo. */
export const Toolbar: Component = () => {
  const notesMode = useValue($notesMode);
  const [toggleNotesMode] = useAction($notesModeToggled);
  const [reset] = useAction($gameReset);
  const [undo] = useAction($moveUndone);

  return (
    <Flex as="div" role="toolbar" aria-label="Game" class={css.toolbar}>
      <Tool testId="reset" label="Reset" onPress={() => reset()}>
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
    </Flex>
  );
};
