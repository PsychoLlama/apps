import { Container, Flex, Heading, Text } from '@lib/ui';
import { MotionSettings, ThemeSettings } from '@kit/settings';
import { LogFilterSettings, LogStorageSettings } from '@kit/devtools';
import { GalleryView } from '../../layout/gallery-view';

/** The gallery's settings page. */
export const SettingsPage = () => (
  <GalleryView trail={[{ label: 'Settings' }]}>
    <Container as="div" size={2}>
      <Flex as="div" direction="column" gap={5}>
        <Flex as="header" direction="column" gap={2}>
          <Heading as="h1" size={6} weight="medium" selectable={false}>
            Settings
          </Heading>
          <Text as="p" size={2} color="lowContrast" selectable={false}>
            Tune how the gallery looks and behaves.
          </Text>
        </Flex>

        <ThemeSettings />
        <MotionSettings />

        <Flex as="section" direction="column" gap={5}>
          <Heading as="h2" size={5} weight="medium" selectable={false}>
            Advanced
          </Heading>

          <LogFilterSettings />
          <LogStorageSettings />
        </Flex>
      </Flex>
    </Container>
  </GalleryView>
);
