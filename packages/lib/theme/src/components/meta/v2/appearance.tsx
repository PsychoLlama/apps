import { Meta } from '@solidjs/meta';
import { useClientValue } from '@lib/effects-next/solid';
import { $appearance } from '../../../behavior/appearance';
import { $theme } from '../../../behavior/theme';
import {
  type ColorSchemeId,
  type ColorSchemeOption,
  DEFAULT_THEME_ID,
  THEME_COLOR_META_ID,
  THEME_COLORS,
} from '../../../constants';

// No forced appearance: each tag keeps its own scheme.
const FOLLOW_SYSTEM: ColorSchemeOption = 'system';

/**
 * The Solid 2 half of `#meta/appearance`, selected by the `solid2`
 * condition. `../v1/appearance.tsx` is the other half.
 *
 * Paired `theme-color` meta tags drive the browser-chrome color per OS
 * scheme. Pre-rendered with the `DEFAULT_THEME_ID` variant's page
 * background; the prelude swaps both to the persisted theme before paint
 * via the `id` lookup, then they follow the theme and appearance once
 * the client has them.
 */
export const Appearance = () => {
  // The defaults until the client has the stored values, so the
  // prerender and hydration agree.
  const theme = useClientValue($theme, DEFAULT_THEME_ID);
  const appearance = useClientValue($appearance, FOLLOW_SYSTEM);

  // Keep one tag on the theme's page background for its scheme. A forced
  // appearance collapses both tags onto its color; otherwise each tag's
  // `prefers-color-scheme` media query would pick the wrong one.
  const color = (scheme: ColorSchemeId) => {
    const forced = appearance();

    return THEME_COLORS[theme()][forced === 'system' ? scheme : forced];
  };

  return (
    <>
      <Meta
        id={THEME_COLOR_META_ID.light}
        name="theme-color"
        media="(prefers-color-scheme: light)"
        content={color('light')}
      />
      <Meta
        id={THEME_COLOR_META_ID.dark}
        name="theme-color"
        media="(prefers-color-scheme: dark)"
        content={color('dark')}
      />
    </>
  );
};
