import { Flex, Heading, Link } from '@lib/ui';
import type { GalleryGroup } from '@lib/gallery';
import type { Listing } from './listing';
import { ListingColumn } from './listing-column';
import * as css from './listing-group.css';

/**
 * A group: its `label` as an anchor-linked heading over the group's listing
 * column. The anchor is the group's `id` suffixed with `-group`, keeping it
 * distinct from listing anchors (those use the raw listing title).
 */
export const ListingGroup = (props: {
  group: GalleryGroup;
  listings: Listing[];
}) => (
  <Flex as="section" direction="column" gap={5} class={css.group}>
    <Heading
      as="h2"
      id={`${props.group.id}-group`}
      size={6}
      weight="bold"
      selectable={false}
    >
      <Link
        href={`#${props.group.id}-group`}
        color="neutral"
        highContrast
        underline="hover"
        testId={`gallery-group-${props.group.id}`}
      >
        {props.group.label}
      </Link>
    </Heading>
    <ListingColumn listings={props.listings} level="h3" />
  </Flex>
);
