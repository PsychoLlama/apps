import { render } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import { $setAppearance } from '../../../../behavior/appearance';
import { $setTheme } from '../../../../behavior/theme';
import {
  COLOR_SCHEME_STORAGE_KEY,
  DEFAULT_THEME_ID,
  THEME_COLOR_META_ID,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  type ColorSchemeId,
} from '../../../../constants';
import { Appearance } from '../appearance';

// The tag's color, as the browser reads it.
const colorOf = (scheme: ColorSchemeId) =>
  document.head
    .querySelector(`meta#${THEME_COLOR_META_ID[scheme]}`)
    ?.getAttribute('content');

beforeEach(() => {
  localStorage.clear();
});

describe('Appearance', () => {
  it('starts each tag on the default theme', async () => {
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Appearance />
      </Effects>
    ));

    await vi.waitFor(() => {
      expect(colorOf('light')).toBe(THEME_COLORS[DEFAULT_THEME_ID].light);
      expect(colorOf('dark')).toBe(THEME_COLORS[DEFAULT_THEME_ID].dark);
    });
    unmount();
  });

  it('follows the stored theme', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'jade');
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Appearance />
      </Effects>
    ));

    await vi.waitFor(() => {
      expect(colorOf('light')).toBe(THEME_COLORS.jade.light);
      expect(colorOf('dark')).toBe(THEME_COLORS.jade.dark);
    });
    unmount();
  });

  it('puts both tags on a forced appearance', async () => {
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, 'dark');
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Appearance />
      </Effects>
    ));

    await vi.waitFor(() => {
      expect(colorOf('light')).toBe(THEME_COLORS[DEFAULT_THEME_ID].dark);
      expect(colorOf('dark')).toBe(THEME_COLORS[DEFAULT_THEME_ID].dark);
    });
    unmount();
  });

  it('follows changes in place', async () => {
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Appearance />
      </Effects>
    ));
    const setTheme = effects.run($setTheme);
    const setAppearance = effects.run($setAppearance);

    setTheme('jade');
    setAppearance('light');
    flush();

    await vi.waitFor(() => {
      expect(colorOf('light')).toBe(THEME_COLORS.jade.light);
      expect(colorOf('dark')).toBe(THEME_COLORS.jade.light);
    });
    unmount();
  });

  it('takes its tags away when unmounted', async () => {
    await using effects = createTestController();
    const Effects = effects.createRenderContext();
    const { unmount } = render(() => (
      <Effects>
        <Appearance />
      </Effects>
    ));
    await vi.waitFor(() => expect(colorOf('light')).toBeDefined());

    unmount();

    await vi.waitFor(() => expect(colorOf('light')).toBeUndefined());
  });
});
