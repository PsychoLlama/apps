import { For } from 'solid-js';
import { Container, Flex, Heading, Text } from '@lib/ui';
import { FrameBody, SiteHeader } from '@kit/shell';
import { ExperimentCard } from './experiment-card';
import { EXPERIMENTS } from './experiments';
import * as css from './page.css';

/**
 * The scratchpad's front door at `/scratchpad`: an index of the
 * experiments living on the routes beneath it. Nothing is experimented
 * with here — this page only points at the subroutes that do, the way the
 * suite launcher points at apps.
 *
 * Starting a new experiment means giving it a directory here, mounting
 * its page in the host app, and adding an entry in {@link EXPERIMENTS}.
 */
export const ScratchpadPage = () => (
  <>
    <SiteHeader title="Scratchpad" />

    <FrameBody as="section">
      <Flex as="div" direction="column" align="center" gap={6} grow>
        <Flex as="hgroup" direction="column" align="center" gap={3}>
          <Heading as="h1" size={8} trim="start" selectable={false}>
            Scratchpad
          </Heading>
          <Text
            as="p"
            size={3}
            color="lowContrast"
            trim="end"
            selectable={false}
          >
            Experiments and in-progress work.
          </Text>
        </Flex>

        <Container as="div" size={2}>
          <Flex
            as="ul"
            direction="column"
            gap={3}
            class={css.list}
            aria-label="Experiments"
          >
            <For each={EXPERIMENTS}>
              {(experiment) => <ExperimentCard experiment={experiment} />}
            </For>
          </Flex>
        </Container>
      </Flex>
    </FrameBody>
  </>
);
