import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $itemMenu, $itemMenuToggled } from '../item-menu';

describe('$itemMenu', () => {
  it('starts with no menu open', async () => {
    await using effects = createTestController();

    expect(effects.run($itemMenu)()).toBeNull();
  });

  it('holds the item whose menu opened until it closes', async () => {
    await using effects = createTestController();
    const itemMenu = effects.run($itemMenu);
    const toggled = effects.run($itemMenuToggled);

    toggled('note', true);
    flush();
    expect(itemMenu()).toBe('note');

    toggled('note', false);
    flush();
    expect(itemMenu()).toBeNull();
  });

  it('ignores a close from a menu that is no longer the open one', async () => {
    await using effects = createTestController();
    const itemMenu = effects.run($itemMenu);
    const toggled = effects.run($itemMenuToggled);

    toggled('note', true);
    flush();

    // Solid applies both at once, so the close can't go by what's showing.
    toggled('file', true);
    toggled('note', false);

    flush();
    expect(itemMenu()).toBe('file');
  });
});
