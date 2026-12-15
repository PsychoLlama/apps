import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';
import { Flex } from '@lib/ui';
import { DEFAULT_THEME_ID } from '@lib/theme/meta';
import { RealUserMeasurements } from '@lib/shell/rum';

/**
 * The page around the app, rendered once on the server. The build adds
 * the app's scripts and styles to `<head>`.
 */
export default function Document(props: ParentProps) {
  return (
    <html lang="en" data-theme={DEFAULT_THEME_ID}>
      <head>
        <meta charset="utf-8" />
        <HydrationScript />
      </head>

      <body>
        <Flex as="div" id="app" direction="column" grow>
          {props.children}
        </Flex>

        <RealUserMeasurements domain="psychollama.io" />
      </body>
    </html>
  );
}
