import { Callout, Container, Flex, NoScript, Text } from '@lib/ui';
import { Frame, FrameBody, SiteHeader } from '@kit/shell';
import {
  AppearanceSettings,
  MotionSettings,
  SettingsHeading,
  ThemeSettings,
} from '@kit/settings';
import IconAlert from 'virtual:icons/mdi/alert-outline';

/** The settings page. Each group reads and writes its own preference. */
export const SettingsPage = () => (
  <Frame>
    <SiteHeader title="Settings" />

    <FrameBody>
      <Container as="div" size={2}>
        <Flex as="div" direction="column" gap={5}>
          <Flex as="header" direction="column" gap={2}>
            <SettingsHeading />
            <Text as="p" size={2} color="lowContrast" selectable={false}>
              Tune how the apps look and behave.
            </Text>
          </Flex>

          <NoScript>
            <Callout color="warning" icon={<IconAlert />}>
              <Text as="span" size={2} selectable={false}>
                These controls need JavaScript. Enable it to change any of the
                settings on this page.
              </Text>
            </Callout>
          </NoScript>

          <ThemeSettings />
          <AppearanceSettings />
          <MotionSettings />
        </Flex>
      </Container>
    </FrameBody>
  </Frame>
);
