/**
 * Test helper for a render that is expected to throw.
 */

import { Errored } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { render } from '@solidjs/testing-library';

/**
 * Render something expected to throw and answer with its error's
 * message. An empty string when nothing threw.
 *
 * Under a boundary, because on Solid 2 an error that escapes every one
 * halts reactivity for the tests that follow.
 */
export const renderFailure = (ui: () => JSX.Element): string => {
  let caught: unknown;
  render(() => (
    <Errored
      fallback={(error) => {
        caught = error();

        return null;
      }}
    >
      {ui()}
    </Errored>
  ));

  return caught instanceof Error ? caught.message : '';
};
