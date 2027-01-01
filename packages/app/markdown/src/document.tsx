import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';
import { Flex } from '@lib/ui';
import { DEFAULT_THEME_ID } from '@lib/theme/meta';

/**
 * The page around the app, rendered once on the server. The build adds
 * the app's scripts and styles to `<head>`.
 *
 * Leaves out the analytics other apps have. A preview's address holds a
 * token for a program on the reader's device, and third-party scripts
 * could read it.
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
      </body>
    </html>
  );
}
