import { For, Show } from 'solid-js';
import { Callout, Flex } from '@lib/ui';
import type { GalleryGroup } from '@lib/gallery';
import type { Listing } from './listing';
import { ListingColumn } from './listing-column';
import { ListingGroup } from './listing-group';

/** A group paired with the listings that declared its id. */
interface ListingBucket {
  group: GalleryGroup;
  listings: Listing[];
}

/**
 * Partition pre-sorted listings into their package's declared groups, keeping
 * the manifest's group order and dropping empty buckets. Listings arrive sorted
 * by title, so each bucket inherits that order.
 */
const groupListings = (
  listings: Listing[],
  groups: ReadonlyArray<GalleryGroup>,
): ListingBucket[] =>
  groups
    .map((group) => ({
      group,
      listings: listings.filter((listing) => listing.group === group.id),
    }))
    .filter((bucket) => bucket.listings.length > 0);

/**
 * A manifest's listings, sorted by title. A package with no declared groups
 * renders one flat column; a package with groups buckets its listings under a
 * heading per group, ordered by the manifest's group declaration.
 */
export const ManifestListings = (props: {
  listings: Listing[];
  groups: ReadonlyArray<GalleryGroup>;
}) => (
  <Show
    when={props.listings.length > 0}
    fallback={
      <Flex as="div" align="start">
        <Callout color="neutral" size={1}>
          This gallery is empty.
        </Callout>
      </Flex>
    }
  >
    <Show
      when={props.groups.length > 0}
      fallback={<ListingColumn listings={props.listings} />}
    >
      <Flex as="div" direction="column">
        <For each={groupListings(props.listings, props.groups)}>
          {(bucket) => (
            <ListingGroup group={bucket.group} listings={bucket.listings} />
          )}
        </For>
      </Flex>
    </Show>
  </Show>
);
