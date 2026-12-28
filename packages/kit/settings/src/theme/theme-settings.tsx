import { useAction, useClientValue } from '@lib/effects/solid';
import { Select } from '@lib/ui';
import { DEFAULT_THEME_ID, THEMES } from '@lib/theme';
import { $setTheme, $theme } from '@lib/theme/behavior';
import { ResetButton } from '../reset-button';
import { SettingsSection } from '../settings-section';
import * as css from './theme-settings.css';

const headingId = 'settings-theme-heading';

const OPTIONS = THEMES.map(({ id, label }) => ({ value: id, label }));

/**
 * The Theme section: sets the app's primary color. Reads/writes the
 * active theme through `@lib/theme` — choosing one flips
 * `<html data-theme>` and persists the choice to localStorage.
 */
export const ThemeSettings = () => (
  <SettingsSection
    title="Theme"
    headingId={headingId}
    description="Sets the app's primary color."
    action={<ResetTheme />}
  >
    <ThemePicker />
  </SettingsSection>
);

const ThemePicker = () => {
  const theme = useClientValue($theme);
  const [setTheme] = useAction($setTheme);

  // The server can't know the persisted preference. A skeleton beats
  // flashing the wrong selection.
  return (
    <Select
      testId="theme-picker"
      options={OPTIONS}
      value={theme()}
      skeleton={theme() === undefined}
      onValueChange={(next) => setTheme(next)}
      class={css.picker}
      aria-labelledby={headingId}
    />
  );
};

// Snaps the theme back to `DEFAULT_THEME_ID`. Disabled while the theme
// is already default. Hidden until the preference is read off `<html>`,
// like the other resets on the page.
const ResetTheme = () => {
  const theme = useClientValue($theme);
  const [setTheme] = useAction($setTheme);

  return (
    <ResetButton
      testId="theme-picker-reset"
      label="Reset theme"
      ready={theme() !== undefined}
      disabled={theme() === DEFAULT_THEME_ID}
      onReset={() => setTheme(DEFAULT_THEME_ID)}
    />
  );
};
