import { Card, Flex, Heading, Text } from '@lib/ui';
import type { ExperimentEntry } from '../experiments';
import * as css from './experiment-card.css';

/** A single experiment entry — a card linking to one route. */
export const ExperimentCard = (props: { experiment: ExperimentEntry }) => (
  <Flex as="li" class={css.item}>
    <Card
      as="a"
      href={props.experiment.href}
      size={3}
      variant="surface"
      class={css.card}
    >
      <Flex as="div" direction="column" gap={2}>
        <Flex as="div" align="center" gap={2}>
          <props.experiment.Icon
            width="20"
            height="20"
            class={css.icon}
            aria-hidden="true"
          />
          <Heading as="h2" size={3} weight="medium" selectable={false}>
            {props.experiment.name}
          </Heading>
        </Flex>
        <Text as="p" size={2} color="lowContrast" trim="end" selectable={false}>
          {props.experiment.description}
        </Text>
      </Flex>
    </Card>
  </Flex>
);
