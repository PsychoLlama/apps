import { type Component } from 'solid-js';
import { SettingsSection } from '@app/settings/components';
import { useAction, useClientValue } from '@lib/effects/solid';
import { RadioCardsItem, RadioCardsRoot } from '@lib/ui';
import { $autoStart, $setAutoStart } from '../effects';
import * as css from './camera-settings.css';

const headingId = 'settings-camera-heading';

/**
 * The Camera section: whether the camera starts on its own when the app
 * opens. Saved on this device and shared with the app's other tabs.
 */
export const CameraSettings: Component = () => {
  const autoStart = useClientValue($autoStart);
  const setAutoStart = useAction($setAutoStart);

  // The saved choice can't be known during pre-render. A skeleton beats
  // flashing the wrong selection.
  const selected = () => {
    const option = autoStart();
    if (!option) return null;
    return option.enabled ? 'automatic' : 'manual';
  };

  return (
    <SettingsSection
      title="Camera"
      headingId={headingId}
      description="How the camera starts when the app opens."
    >
      <RadioCardsRoot
        testId="auto-start"
        name="auto-start"
        value={selected()}
        skeleton={!autoStart.ready}
        onValueChange={(next) => setAutoStart(next === 'automatic')}
        gap={3}
        class={css.root}
        aria-labelledby={headingId}
      >
        <RadioCardsItem testId="auto-start-automatic" value="automatic">
          Automatic
        </RadioCardsItem>
        <RadioCardsItem testId="auto-start-manual" value="manual">
          Manual
        </RadioCardsItem>
      </RadioCardsRoot>
    </SettingsSection>
  );
};
