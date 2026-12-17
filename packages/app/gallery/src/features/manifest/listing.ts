import type { GalleryListing, GallerySection } from '@lib/gallery';

/** A listing erased to the registry's shared shape (see `@lib/gallery`). */
export type Listing = GalleryListing<unknown, string>;

/** One of a listing's permutation views, erased the same way. */
export type Section = GallerySection<unknown>;
