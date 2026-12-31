import { lazy, Loading } from 'solid-js';
import { ErrorBoundary, useAction, useValue } from '@lib/effects/solid';
import { Button, Dialog, Flex, Text } from '@lib/ui';
import { $devtoolsClosed, $devtoolsOpen } from './devtools';

const DevtoolsPanel = lazy(() => import('./devtools-panel'), {
  export: 'DevtoolsPanel',
});

/**
 * The developer tools window. Mount it once per app, inside
 * `<EffectsRoot>` but outside the app's error boundary, so the tools
 * still work after a page crashes. `<DevtoolsTrigger>` opens it.
 */
export const Devtools = () => {
  const open = useValue($devtoolsOpen);
  const [close] = useAction($devtoolsClosed);

  return (
    <Dialog
      testId="devtools"
      open={open()}
      onOpenChange={close}
      title="Developer tools"
    >
      <Flex as="div" direction="column" gap={5}>
        {/* Nothing above this catches errors, so without a boundary here
            a broken tool would take the whole app down. */}
        <ErrorBoundary
          fallback={() => (
            <Text as="p" size={2} color="lowContrast" selectable={false}>
              The tools failed to load. Reload the page to try again.
            </Text>
          )}
        >
          <Loading>
            <DevtoolsPanel />
          </Loading>
        </ErrorBoundary>

        <Flex as="footer" justify="end">
          {/* Takes focus so the filter doesn't: focusing a field pops the
              keyboard up on phones. */}
          <Button
            testId="devtools-close"
            variant="soft"
            color="neutral"
            autofocus
            onClick={close}
          >
            Close
          </Button>
        </Flex>
      </Flex>
    </Dialog>
  );
};
