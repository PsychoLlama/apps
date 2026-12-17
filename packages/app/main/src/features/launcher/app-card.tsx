import { Card, Flex, Heading, Text } from '@lib/ui';
import IconChevronRight from 'virtual:icons/mdi/chevron-right';
import type { AppEntry } from './apps';
import * as css from './app-card.css';

/** A single launcher entry — a card linking to one app. */
export const AppCard = (props: { app: AppEntry }) => (
  <Flex as="li" class={css.item}>
    <Card
      as="a"
      href={props.app.href}
      size={3}
      variant="surface"
      class={css.card}
    >
      <Flex as="div" align="center" gap={4}>
        <Flex as="div" direction="column" gap={2} grow>
          <Flex as="div" align="center" gap={2}>
            <props.app.Icon
              width="20"
              height="20"
              class={css.icon}
              aria-hidden="true"
            />
            <Heading as="h2" size={3} weight="medium" selectable={false}>
              {props.app.name}
            </Heading>
          </Flex>
          <Text
            as="p"
            size={2}
            color="lowContrast"
            trim="end"
            selectable={false}
          >
            {props.app.description}
          </Text>
        </Flex>
        <IconChevronRight
          width="20"
          height="20"
          class={css.chevron}
          aria-hidden="true"
        />
      </Flex>
    </Card>
  </Flex>
);
