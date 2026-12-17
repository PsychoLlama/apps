import { For } from 'solid-js';
import { Container, Flex, Heading, LinkButton, Separator, Text } from '@lib/ui';
import { Frame, FrameBody, SiteHeader } from '@kit/shell';
import IconCog from 'virtual:icons/mdi/cog-outline';
import IconGithub from 'virtual:icons/mdi/github';
import { AppCard } from './app-card';
import { APPS, DEV_APPS } from './apps';
import * as css from './page.css';

/**
 * The launcher is the suite's front door, so it carries the suite-level
 * chrome: global settings ride the header's `actions` slot (only here —
 * they'd read as app-specific anywhere else) and the source link lives
 * in the footer.
 */
export const LauncherPage = () => (
  <Frame>
    <SiteHeader
      actions={
        <LinkButton
          testId="settings"
          href="/settings"
          aria-label="Settings"
          variant="ghost"
          color="neutral"
        >
          <IconCog width="24" height="24" />
        </LinkButton>
      }
    />

    <FrameBody as="section">
      <Flex as="div" direction="column" align="center" gap={6} grow>
        <Flex as="hgroup" direction="column" align="center" gap={3}>
          <Heading as="h1" size={8} trim="start" selectable={false}>
            Apps
          </Heading>
          <Text
            as="p"
            size={3}
            color="lowContrast"
            trim="end"
            selectable={false}
          >
            A handful of small, single-purpose tools.
          </Text>
        </Flex>

        <Container as="div" size={2}>
          <Flex as="div" direction="column" gap={5}>
            <Flex
              as="ul"
              direction="column"
              gap={3}
              class={css.list}
              aria-label="Apps"
            >
              <For each={APPS}>{(app) => <AppCard app={app} />}</For>
            </Flex>

            {/* The label names the list below it, which carries the
                same name via `aria-label`. Announcing it twice adds
                nothing, so the divider stays decorative. */}
            <Flex as="div" align="center" gap={3} aria-hidden="true">
              <Separator decorative class={css.rule} />
              <Text as="span" size={1} color="lowContrast" selectable={false}>
                Development Tools
              </Text>
              <Separator decorative class={css.rule} />
            </Flex>

            <Flex
              as="ul"
              direction="column"
              gap={3}
              class={css.list}
              aria-label="Development Tools"
            >
              <For each={DEV_APPS}>{(app) => <AppCard app={app} />}</For>
            </Flex>
          </Flex>
        </Container>
      </Flex>

      <Flex as="footer" justify="end" class={css.footer}>
        <LinkButton
          testId="github"
          href="https://github.com/PsychoLlama/apps"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Source on GitHub"
          variant="ghost"
          color="neutral"
        >
          <IconGithub width="20" height="20" />
        </LinkButton>
      </Flex>
    </FrameBody>
  </Frame>
);
