import { type Component } from 'solid-js';
import { useAction, useClientValue } from '@lib/effects/solid';
import { Checkbox } from '@lib/ui';
import { $autoStart, $setAutoStart } from '../effects';

/**
 * Whether the camera opens on its own when the app loads. Saved on this
 * device and shared with the app's other tabs.
 */
export const CameraSettings: Component = () => {
  const autoStart = useClientValue($autoStart);
  const setAutoStart = useAction($setAutoStart);

  // The saved choice can't be known during pre-render. A skeleton beats
  // flashing the wrong state.
  return (
    <Checkbox
      testId="auto-start"
      checked={autoStart()?.enabled ?? true}
      skeleton={!autoStart.ready}
      onCheckedChange={setAutoStart}
    >
      Start scanning when the app opens, if camera access is allowed.
    </Checkbox>
  );
};
