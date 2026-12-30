import { type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { defineCell, defineCommand } from '@lib/state';
import { DropdownMenu, DropdownMenuItem } from '@lib/ui';
import IconHint from 'virtual:icons/mdi/lightbulb';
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

  return (
    <DropdownMenu
      testId="hint-menu"
      display="block"
      side="top"
      align="center"
      color="neutral"
      open={open()}
      onOpenChange={setOpen}
      content={
        <>
          <DropdownMenuItem
            testId="hint-single"
            onSelect={() => takeHint('single')}
          >
            Hint
          </DropdownMenuItem>
          <DropdownMenuItem
            testId="hint-validate"
            onSelect={() => takeHint('validate')}
          >
            Validate
          </DropdownMenuItem>
          <DropdownMenuItem
            testId="hint-mismatches"
            onSelect={() => takeHint('mismatches')}
          >
            Mismatches
          </DropdownMenuItem>
          <DropdownMenuItem
            testId="hint-auto-notes"
            onSelect={() => takeHint('auto-notes')}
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
