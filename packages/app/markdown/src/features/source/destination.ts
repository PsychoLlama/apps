/**
 * Decides which addresses in a document may become links and images. The
 * document isn't trusted: the page holds access to the reader's device.
 *
 * @module
 */

const LINKS = new Set(['http:', 'https:', 'mailto:']);
const IMAGES = new Set(['http:', 'https:']);

const allow = (url: string, protocols: ReadonlySet<string>) => {
  const parsed = URL.parse(url);
  return parsed && protocols.has(parsed.protocol) ? parsed.href : undefined;
};

/**
 * The address to link to. `undefined` if it's unsafe, or relative: it's
 * relative to a file the page can't reach.
 */
export const linkDestination = (url: string): string | undefined =>
  allow(url, LINKS);

/** The address to load an image from, as {@link linkDestination}. */
export const imageSource = (url: string): string | undefined =>
  allow(url, IMAGES);
