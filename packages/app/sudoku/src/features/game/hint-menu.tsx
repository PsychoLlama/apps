import { type Component } from 'solid-js';
import { useAction, useClientValue, useValue } from '@lib/effects/solid';
import { defineCell, defineCommand } from '@lib/state';
import { getDefaultValue } from '@lib/runtime-config';
import { DropdownMenu, DropdownMenuItem } from '@lib/ui';
import IconHint from 'virtual:icons/mdi/lightbulb';
import { noteCleanup } from '../../config';
import { $noteCleanup } from '../preferences/assists';
import type { HintKind } from './game';
import { $takeHint } from './take-hint';
import { Tool } from './tool';

/** Whether the menu is showing. */
const $menuOpen = defineCell(() => false);

/** The menu opened or closed. */
const $menuToggled = defineCommand(
  [$menuOpen],
  ([, write]) =>
    (open: boolean) => {
      write(open);
    },
);

/** The toolbar's hint button, and the kinds of help it offers. */
export const HintMenu: Component = () => {
  const open = useValue($menuOpen);
  const [setOpen] = useAction($menuToggled);
  const [takeHint] = useAction($takeHint);
  const cleanup = useClientValue($noteCleanup, getDefaultValue(noteCleanup));

  const take = (kind: HintKind) => takeHint(kind, cleanup().enabled);

  return (
    <DropdownMenu
      testId="hint-menu"
      display="block"
      side="top"
      align="center"
      open={open()}
      onOpenChange={setOpen}
      content={
        <>
          <DropdownMenuItem
            testId="hint-single"
            onSelect={() => take('single')}
          >
            Hint
          </DropdownMenuItem>
          <DropdownMenuItem
            testId="hint-validate"
            onSelect={() => take('validate')}
          >
            Validate
          </DropdownMenuItem>
          <DropdownMenuItem
            testId="hint-mismatches"
            onSelect={() => take('mismatches')}
          >
            Mismatches
          </DropdownMenuItem>
          <DropdownMenuItem
            testId="hint-auto-notes"
            onSelect={() => take('auto-notes')}
          >
            Auto-notes
          </DropdownMenuItem>
        </>
      }
    >
      {(trigger) => (
        <Tool testId="hint" label="Hints" menu={trigger}>
          <IconHint width="20" height="20" aria-hidden="true" />
        </Tool>
      )}
    </DropdownMenu>
  );
};
