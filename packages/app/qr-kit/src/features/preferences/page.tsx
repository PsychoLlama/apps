import { type Component } from 'solid-js';
import {
  AppearanceSettings,
  MotionSettings,
  SettingsHeading,
  ThemeSettings,
} from '@kit/settings';
import { Frame, FrameBody } from '@kit/shell';
import { Callout, Container, Flex, NoScript, Text } from '@lib/ui';
import IconAlert from 'virtual:icons/mdi/alert-outline';
import { ReaderHeader } from '../../layout/reader-header';
import { ScannerSettings } from './scanner-settings';

/**
 * The settings page. The reader's own settings come first, then the
 * look-and-feel controls it shares with the rest of the suite.
 */
export const PreferencesPage: Component = () => (
  <Frame>
    <ReaderHeader trail={[{ label: 'Settings' }]} />

    <FrameBody>
      <Container as="div" size={2}>
        <Flex as="div" direction="column" gap={6}>
          <SettingsHeading />

          <NoScript>
            <Callout color="warning" icon={<IconAlert />}>
              <Text as="span" size={2} selectable={false}>
                These controls need JavaScript. Turn it on to change settings.
              </Text>
            </Callout>
          </NoScript>

          <ScannerSettings />
          <AppearanceSettings />
          <MotionSettings />
          <ThemeSettings />
        </Flex>
      </Container>
    </FrameBody>
  </Frame>
);
