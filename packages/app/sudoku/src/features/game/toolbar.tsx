import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex, IconButton } from '@lib/ui';
import IconHint from 'virtual:icons/mdi/lightbulb';
import IconNotes from 'virtual:icons/mdi/pencil';
import IconReset from 'virtual:icons/mdi/refresh';
import IconUndo from 'virtual:icons/mdi/undo';
import { $notesMode, $notesModeToggled } from './notes-mode';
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
      <IconButton
        testId="reset"
        aria-label="Reset"
        size={3}
        m={2}
        variant="ghost"
        color="neutral"
        radius="full"
        class={css.tool}
      >
        <IconReset width="24" height="24" aria-hidden="true" />
      </IconButton>

      <IconButton
        testId="hint"
        aria-label="Hint"
        size={3}
        m={2}
        variant="ghost"
        color="neutral"
        radius="full"
        class={css.tool}
      >
        <IconHint width="24" height="24" aria-hidden="true" />
      </IconButton>

      <IconButton
        testId="notes"
        aria-label="Notes"
        aria-pressed={notesMode() ? 'true' : 'false'}
        size={3}
        m={2}
        variant="ghost"
        color="neutral"
        radius="full"
        class={[css.tool, { [css.active]: notesMode() }]}
        onClick={() => toggleNotesMode()}
      >
        <IconNotes width="24" height="24" aria-hidden="true" />
      </IconButton>

      <IconButton
        testId="undo"
        aria-label="Undo"
        size={3}
        m={2}
        variant="ghost"
        color="neutral"
        radius="full"
        class={css.tool}
      >
        <IconUndo width="24" height="24" aria-hidden="true" />
      </IconButton>
    </Flex>
  );
};
