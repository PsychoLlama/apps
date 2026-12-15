import { For } from 'solid-js';
import { useAction, useClientValue } from '@lib/effects-next/solid';
import { SegmentedControlItem, SegmentedControlRoot } from '@lib/ui';
import type { ColorSchemeOption } from '@lib/theme';
import { $appearance, $setAppearance } from '@lib/theme/behavior';
import { ResetButton } from './reset-button';
import { SettingsSection } from './settings-section';
import * as css from './appearance-settings.css';

const headingId = 'settings-appearance-heading';

interface AppearanceOption {
  id: ColorSchemeOption;
  label: string;
}

// No icons. A three-segment track carrying icon + label overflows a
// 320px viewport, and the control can't shrink below `max-content`.
const OPTIONS: ReadonlyArray<AppearanceOption> = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
];

/**
 * The Appearance section: light/dark/system. Reads/writes through
 * `@lib/theme` — selecting a segment flips `<html data-color-scheme>`
 * (or drops it, for "System") and persists the choice to localStorage.
 */
export const AppearanceSettings = () => (
  <SettingsSection
    title="Appearance"
    headingId={headingId}
    description="Sets the app's color scheme."
    action={<ResetAppearance />}
  >
    <AppearancePicker />
  </SettingsSection>
);

const AppearancePicker = () => {
  const appearance = useClientValue($appearance, null);
  const [setAppearance] = useAction($setAppearance);

  // The server can't know the persisted preference. A skeleton beats
  // flashing the wrong selection.
  return (
    <SegmentedControlRoot
      testId="appearance-picker"
      name="appearance"
      value={appearance()}
      skeleton={appearance() === null}
      onValueChange={(next) => setAppearance(next as ColorSchemeOption)}
      class={css.control}
      aria-labelledby={headingId}
    >
      <For each={OPTIONS}>
        {(entry) => (
          <SegmentedControlItem
            testId={`appearance-picker-${entry.id}`}
            value={entry.id}
          >
            {entry.label}
          </SegmentedControlItem>
        )}
      </For>
    </SegmentedControlRoot>
  );
};

// Hands the color scheme back to `'system'` — the no-override default
// that drops the persisted key and lets `@media (prefers-color-scheme)`
// take over. Disabled while already on `'system'`. Hidden until the
// preference is read off `<html>`, like the log filter's reset.
const ResetAppearance = () => {
  const appearance = useClientValue($appearance);
  const [setAppearance] = useAction($setAppearance);

  return (
    <ResetButton
      testId="appearance-picker-reset"
      label="Reset appearance"
      ready={appearance() !== undefined}
      disabled={appearance() === 'system'}
      onReset={() => setAppearance('system')}
    />
  );
};
