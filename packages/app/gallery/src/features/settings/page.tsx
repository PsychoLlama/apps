import { Container, Flex, Text } from '@lib/ui';
import { MotionSettings, SettingsHeading, ThemeSettings } from '@kit/settings';
import { GalleryView } from '../../layout/gallery-view';

/** The gallery's settings page. */
export const SettingsPage = () => (
  <GalleryView trail={[{ label: 'Settings' }]}>
    <Container as="div" size={2}>
      <Flex as="div" direction="column" gap={5}>
        <Flex as="header" direction="column" gap={2}>
          <SettingsHeading />
          <Text as="p" size={2} color="lowContrast" selectable={false}>
            Tune how the gallery looks and behaves.
          </Text>
        </Flex>

        <ThemeSettings />
        <MotionSettings />
      </Flex>
    </Container>
  </GalleryView>
);
