import { DevtoolsTrigger } from '@kit/devtools';
import { Heading } from '@lib/ui';

/**
 * The heading at the top of a settings page. Tap it five times to open
 * the developer tools.
 */
export const SettingsHeading = () => (
  <DevtoolsTrigger>
    <Heading as="h1" size={6} weight="medium" selectable={false}>
      Settings
    </Heading>
  </DevtoolsTrigger>
);
