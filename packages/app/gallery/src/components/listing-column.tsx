import { For } from 'solid-js';
import { Flex } from '@lib/ui';
import type { Listing } from './listing';
import { ListingView } from './listing-view';

/** A column of `ListingView`s, sorted by title. */
export const ListingColumn = (props: {
  listings: Listing[];

  /** Title heading level. `h3` when nested under a group heading. */
  level?: 'h2' | 'h3';
}) => (
  <Flex as="div" direction="column" gap={8}>
    <For each={props.listings}>
      {(listing) => <ListingView listing={listing} level={props.level} />}
    </For>
  </Flex>
);
