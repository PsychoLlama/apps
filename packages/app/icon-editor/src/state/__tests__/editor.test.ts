import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import {
  DEFAULT_ICON_EDITOR_STATE,
  $editor,
  $editorReset,
  $iconPicked,
  $iconResolveStarted,
  $iconResolved,
  $loading,
  $packChosen,
  $paddingChanged,
  $paletteChanged,
  $pickerClosed,
  $pickerOpened,
  $rail,
  $shapeChanged,
  $urlHydrated,
  shareParamsOf,
} from '../editor';
import { $iconEntries, $picker, DEFAULT_PACK_ID, entryKey } from '../picker';
import type { IconRef } from '../../icons';

const sampleIcon: IconRef = {
  pack: 'mdi',
  name: 'home',
  body: '<path d="M0 0"/>',
  width: 24,
  height: 24,
};

const otherIcon: IconRef = {
  pack: 'tabler',
  name: 'rocket',
  body: '<path d="M1 1"/>',
  width: 24,
  height: 24,
};

const style = { palette: 'red', shape: 'circle', padding: 20 } as const;

/** The id a resolution under test starts under. */
const REQUEST_ID = 7;

describe('$iconPicked', () => {
  it('writes the icon and supersedes any in-flight resolve', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const load = effects.run($loading);
    const iconResolveStarted = effects.run($iconResolveStarted);
    const iconPicked = effects.run($iconPicked);

    iconResolveStarted(REQUEST_ID);
    iconPicked(sampleIcon);

    flush();
    expect(editor.icon).toEqual(sampleIcon);

    // Zeroed, so the URL mirror sees a settled icon without waiting.
    expect(load).toEqual({ pending: 0, requestId: undefined });
  });

  it('pulls the picker to the icon’s pack, seeds its body, and closes the picker', async () => {
    await using effects = createTestController();
    const picker = effects.run($picker);
    const entries = effects.run($iconEntries);
    const rail = effects.run($rail);
    const pickerOpened = effects.run($pickerOpened);
    const iconPicked = effects.run($iconPicked);

    pickerOpened('pack-detail');
    iconPicked(otherIcon);

    flush();
    expect(picker.activePackId).toBe('tabler');
    expect(entries().get(entryKey('tabler', 'rocket'))?.body).toBe(
      otherIcon.body,
    );
    expect(rail()).toBe('properties');
  });
});

describe('$paletteChanged / $shapeChanged / $paddingChanged', () => {
  it('write the corresponding style fields', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const paletteChanged = effects.run($paletteChanged);
    const shapeChanged = effects.run($shapeChanged);
    const paddingChanged = effects.run($paddingChanged);

    paletteChanged('red');
    shapeChanged('circle');
    paddingChanged(20);

    flush();
    expect(editor).toMatchObject(style);
  });
});

describe('$editorReset', () => {
  it('restores the canonical defaults and supersedes any pending resolve', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const load = effects.run($loading);
    const iconPicked = effects.run($iconPicked);
    const paletteChanged = effects.run($paletteChanged);
    const iconResolveStarted = effects.run($iconResolveStarted);
    const editorReset = effects.run($editorReset);

    iconPicked(sampleIcon);
    paletteChanged('red');
    iconResolveStarted(REQUEST_ID);
    editorReset();

    flush();
    expect(editor).toEqual(DEFAULT_ICON_EDITOR_STATE);
    expect(load).toEqual({ pending: 0, requestId: undefined });
  });

  it('returns the picker to the default pack so the panel’s pack card matches the blank slate', async () => {
    await using effects = createTestController();
    const picker = effects.run($picker);
    const iconPicked = effects.run($iconPicked);
    const editorReset = effects.run($editorReset);

    iconPicked(otherIcon);
    editorReset();

    flush();
    expect(picker.activePackId).toBe(DEFAULT_PACK_ID);
  });
});

describe('$urlHydrated', () => {
  it('applies style fields without touching the icon while the param is present', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const iconPicked = effects.run($iconPicked);
    const urlHydrated = effects.run($urlHydrated);

    iconPicked(sampleIcon);
    urlHydrated(style, 'mdi:home');

    flush();
    expect(editor).toEqual({ ...style, icon: sampleIcon });
  });

  it('clears the icon when the param is genuinely gone', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const iconPicked = effects.run($iconPicked);
    const urlHydrated = effects.run($urlHydrated);

    iconPicked(sampleIcon);
    urlHydrated(style, undefined);

    flush();
    expect(editor.icon).toBeUndefined();
  });

  it('leaves the icon alone when the absent param is a mirror echo of a pending resolve', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const iconPicked = effects.run($iconPicked);
    const iconResolveStarted = effects.run($iconResolveStarted);
    const urlHydrated = effects.run($urlHydrated);

    iconPicked(sampleIcon);
    iconResolveStarted(REQUEST_ID);
    urlHydrated(style, undefined);

    flush();
    expect(editor.icon).toEqual(sampleIcon);
  });

  it('leaves the icon alone when the param is unparseable', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const iconPicked = effects.run($iconPicked);
    const urlHydrated = effects.run($urlHydrated);

    iconPicked(sampleIcon);
    urlHydrated(style, ':broken');

    flush();
    expect(editor.icon).toEqual(sampleIcon);
  });
});

describe('$pickerOpened / $pickerClosed', () => {
  it('swaps the rail to the icon browser on a given view, and back', async () => {
    await using effects = createTestController();
    const picker = effects.run($picker);
    const rail = effects.run($rail);
    const pickerOpened = effects.run($pickerOpened);
    const pickerClosed = effects.run($pickerClosed);

    pickerOpened('packs');
    flush();
    expect(rail()).toBe('picker');
    expect(picker.view).toBe('packs');

    pickerClosed();
    flush();
    expect(rail()).toBe('properties');
  });
});

describe('$packChosen', () => {
  it('swaps the pack, closes the picker, and strands the old icon', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const picker = effects.run($picker);
    const rail = effects.run($rail);
    const iconPicked = effects.run($iconPicked);
    const pickerOpened = effects.run($pickerOpened);
    const packChosen = effects.run($packChosen);

    iconPicked(sampleIcon);
    pickerOpened('packs');
    packChosen('tabler');

    flush();
    expect(editor.icon).toBeUndefined();
    expect(picker.activePackId).toBe('tabler');
    expect(rail()).toBe('properties');
  });

  it('keeps the icon when the chosen pack is the one it already belongs to', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const iconPicked = effects.run($iconPicked);
    const packChosen = effects.run($packChosen);

    iconPicked(sampleIcon);
    packChosen('mdi');

    flush();
    expect(editor.icon).toEqual(sampleIcon);
  });
});

describe('$iconResolveStarted / $iconResolved', () => {
  it('counts the resolve in flight, then lands its icon in the editor and the picker', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const load = effects.run($loading);
    const picker = effects.run($picker);
    const iconResolveStarted = effects.run($iconResolveStarted);
    const iconResolved = effects.run($iconResolved);

    iconResolveStarted(REQUEST_ID);
    flush();
    expect(load).toEqual({ pending: 1, requestId: REQUEST_ID });

    iconResolved(REQUEST_ID, otherIcon);
    flush();
    expect(load.pending).toBe(0);
    expect(editor.icon).toEqual(otherIcon);
    expect(picker.activePackId).toBe('tabler');
  });

  it('treats a missing icon as a no-op write but still unwinds pending', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const load = effects.run($loading);
    const iconPicked = effects.run($iconPicked);
    const iconResolveStarted = effects.run($iconResolveStarted);
    const iconResolved = effects.run($iconResolved);

    iconPicked(sampleIcon);
    iconResolveStarted(REQUEST_ID);
    iconResolved(REQUEST_ID, undefined);

    flush();
    expect(load.pending).toBe(0);
    expect(editor.icon).toEqual(sampleIcon);
  });

  it('discards a resolve something newer superseded, without going negative', async () => {
    await using effects = createTestController();
    const editor = effects.run($editor);
    const load = effects.run($loading);
    const iconResolveStarted = effects.run($iconResolveStarted);
    const iconPicked = effects.run($iconPicked);
    const iconResolved = effects.run($iconResolved);

    iconResolveStarted(REQUEST_ID);
    iconPicked(sampleIcon);
    iconResolved(REQUEST_ID, otherIcon);

    flush();
    expect(load.pending).toBe(0);
    expect(editor.icon).toEqual(sampleIcon);
  });
});

describe('shareParamsOf', () => {
  const settled = { pending: 0, requestId: undefined };

  it('drops every key sitting at its default so a resting link stays clean', () => {
    flush();
    expect(shareParamsOf(DEFAULT_ICON_EDITOR_STATE, settled)).toEqual({
      icon: null,
      palette: null,
      shape: null,
      pad: null,
    });
  });

  it('encodes the icon and the non-default style fields', () => {
    flush();
    expect(shareParamsOf({ ...style, icon: sampleIcon }, settled)).toEqual({
      icon: 'mdi:home',
      palette: 'red',
      shape: 'circle',
      pad: '20',
    });
  });

  it('omits the icon key entirely while a resolve is pending, so the URL keeps the param it already had', () => {
    const params = shareParamsOf(
      { ...style, icon: sampleIcon },
      { pending: 1, requestId: REQUEST_ID },
    );

    expect(params).not.toHaveProperty('icon');
  });
});
