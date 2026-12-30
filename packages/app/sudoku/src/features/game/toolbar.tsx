import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex } from '@lib/ui';
import IconHint from 'virtual:icons/mdi/lightbulb';
import IconNotes from 'virtual:icons/mdi/pencil';
import IconReset from 'virtual:icons/mdi/refresh';
import IconUndo from 'virtual:icons/mdi/undo';
import { $notesMode, $notesModeToggled } from './notes-mode';
import { Tool } from './tool';
import * as css from './toolbar.css';

/**
 * What acts on the whole game: reset, hint, notes mode, and undo. Only
 * notes mode does anything yet.
 */
export const Toolbar: Component = () => {
  const notesMode = useValue($notesMode);
  const [toggleNotesMode] = useAction($notesModeToggled);

  return (
    <Flex as="div" role="toolbar" aria-label="Game" class={css.toolbar}>
      <Tool testId="reset" label="Reset">
        <IconReset width="20" height="20" aria-hidden="true" />
      </Tool>

      <Tool testId="hint" label="Hint">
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

      <Tool testId="undo" label="Undo">
        <IconUndo width="20" height="20" aria-hidden="true" />
      </Tool>
    </Flex>
  );
};
