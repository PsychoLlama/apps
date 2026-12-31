import { type Component } from 'solid-js';
import {
  AppearanceSettings,
  MotionSettings,
  ThemeSettings,
} from '@kit/settings';
import { LogFilterSettings, LogStorageSettings } from '@kit/devtools';
import { Frame, FrameBody } from '@kit/shell';
import { Callout, Container, Flex, Heading, NoScript, Text } from '@lib/ui';
import IconAlert from 'virtual:icons/mdi/alert-outline';
import { ReaderHeader } from '../../layout/reader-header';
import { ScannerSettings } from './scanner-settings';

/**
 * The settings page. The reader's own settings come first, then the
 * look-and-feel controls it shares with the rest of the suite, then
 * diagnostics.
 */
export const PreferencesPage: Component = () => (
  <Frame>
    <ReaderHeader trail={[{ label: 'Settings' }]} />

    <FrameBody>
      <Container as="div" size={2}>
        <Flex as="div" direction="column" gap={6}>
          <Heading as="h1" size={6} weight="medium" selectable={false}>
            Settings
          </Heading>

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

          <Flex as="section" direction="column" gap={5}>
            <Heading as="h2" size={5} weight="medium" selectable={false}>
              Diagnostics
            </Heading>

            <LogFilterSettings />
            <LogStorageSettings />
          </Flex>
        </Flex>
      </Container>
    </FrameBody>
  </Frame>
);
