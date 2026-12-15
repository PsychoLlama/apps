import { type Component } from 'solid-js';
import { SettingsSection } from '@app/settings/components';
import { useAction, useClientValue } from '@lib/effects-next/solid';
import { CheckboxCardsItem, CheckboxCardsRoot } from '@lib/ui';
import { $autoStart, $setAutoStart } from './auto-start';
import { $opensLinks, $setOpenLinks } from './open-links';

const headingId = 'settings-scanner-heading';

/**
 * The Scanner section: the things the scanner can do without being
 * asked. Each is one checkbox, saved on this device.
 */
export const ScannerSettings: Component = () => {
  const autoStart = useClientValue($autoStart);
  const opensLinks = useClientValue($opensLinks);
  const setAutoStart = useAction($setAutoStart);
  const setOpenLinks = useAction($setOpenLinks);

  // The saved choices can't be known during pre-render. A skeleton beats
  // flashing the wrong boxes.
  const ready = () => autoStart() !== undefined && opensLinks() !== undefined;

  const checked = (): string[] => [
    ...(autoStart()?.enabled ? ['auto-start'] : []),
    ...(opensLinks() ? ['open-links'] : []),
  ];

  // The group reports the whole selection. Only the box that moved is
  // saved, so an untouched setting keeps following its default.
  const save = (next: readonly string[]) => {
    const before = checked();
    const startsCamera = next.includes('auto-start');
    const opens = next.includes('open-links');

    if (startsCamera !== before.includes('auto-start')) {
      void setAutoStart(startsCamera);
    }

    if (opens !== before.includes('open-links')) void setOpenLinks(opens);
  };

  return (
    <SettingsSection title="Scanner" headingId={headingId}>
      <CheckboxCardsRoot
        testId="scanner-settings"
        name="scanner"
        value={checked()}
        skeleton={!ready()}
        onValueChange={save}
        columns={1}
        gap={2}
        aria-labelledby={headingId}
      >
        <CheckboxCardsItem testId="auto-start" value="auto-start">
          Launch the camera automatically.
        </CheckboxCardsItem>
        <CheckboxCardsItem testId="open-links" value="open-links">
          Open scanned links automatically.
        </CheckboxCardsItem>
      </CheckboxCardsRoot>
    </SettingsSection>
  );
};
