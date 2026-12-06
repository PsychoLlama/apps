import { type Component } from 'solid-js';
import { SettingsSection } from '@app/settings/components';
import { useAction, useClientValue } from '@lib/effects/solid';
import { Switch, Text } from '@lib/ui';
import { $autoStart, $setAutoStart } from '../effects';
import * as css from './camera-settings.css';

const headingId = 'settings-camera-heading';

/**
 * The Camera section: whether the camera opens on its own when the app
 * loads. Saved on this device and shared with the app's other tabs.
 */
export const CameraSettings: Component = () => {
  const autoStart = useClientValue($autoStart);
  const setAutoStart = useAction($setAutoStart);

  return (
    <SettingsSection
      title="Camera"
      headingId={headingId}
      description="Applies once you've allowed camera access."
    >
      {/* A `label`, so the text toggles the switch too. */}
      <Text as="label" size={2} selectable={false} class={css.option}>
        {/* The saved choice can't be known during pre-render. A skeleton
            beats flashing the wrong position. */}
        <Switch
          testId="auto-start"
          checked={autoStart()?.enabled ?? true}
          skeleton={!autoStart.ready}
          onCheckedChange={setAutoStart}
        />
        Start scanning when the app opens
      </Text>
    </SettingsSection>
  );
};
