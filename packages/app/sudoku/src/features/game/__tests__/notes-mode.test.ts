import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $notesMode, $notesModeToggled } from '../notes-mode';

describe('notes mode', () => {
  it('starts off, and switches on and back', async () => {
    await using effects = createTestController();
    const notesMode = effects.use($notesMode);
    const toggle = effects.use($notesModeToggled);
    expect(notesMode()).toBe(false);

    toggle();
    flush();
    expect(notesMode()).toBe(true);

    toggle();
    flush();
    expect(notesMode()).toBe(false);
  });
});
