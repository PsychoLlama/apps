/**
 * The result page's address. A scan rides in the URL so a result can be
 * bookmarked, shared, and linked to from the history, with nothing to
 * look up.
 *
 * It rides in the fragment, not the query string. A fragment never
 * leaves the browser, where a query string is sent to the server with
 * every request. A code's contents (a Wi-Fi password, say) stay on the
 * device either way.
 */

/** Enough of a scan to show its result: what was read, and off what. */
export interface ScanRef {
  /** The code's decoded contents, exactly as read. */
  text: string;

  /** The symbology the decoder matched, e.g. `"QR_CODE"`. */
  format: string;
}

/**
 * The page that led to a result. It only shapes the header's trail and
 * the page's next step, never what the result says.
 */
export type ResultSource = 'scan' | 'history' | 'generate';

const SOURCES: readonly string[] = [
  'scan',
  'history',
  'generate',
] satisfies ResultSource[];

/** The query parameter naming a result's {@link ResultSource}. */
const SOURCE_PARAM = 'from';

/** The result page's route. */
const RESULT_PATH = '/result';

/**
 * A QR code's symbology name. Assumed when an address names none, and
 * the only one the app generates.
 */
export const QR_FORMAT = 'QR_CODE';

/**
 * The address of a scan's result page. The format is left out when it's
 * the default, which keeps the common address down to the text.
 *
 * `source` names the page linking there. Unlike the scan, it rides in
 * the query string: it says nothing about the code, and the pre-render
 * has no use for it either way.
 */
export const resultHref = (scan: ScanRef, source?: ResultSource): string => {
  const params = new URLSearchParams({ text: scan.text });
  if (scan.format !== QR_FORMAT) params.set('format', scan.format);

  const query = source ? `?${SOURCE_PARAM}=${source}` : '';

  return `${RESULT_PATH}${query}#${params.toString()}`;
};

/**
 * Read the page that led to a result out of the address's query string
 * (`location.search`). `null` when it names none, or one we don't know:
 * a bookmark, a shared link, an address typed by hand.
 */
export const readSource = (search: string): ResultSource | null => {
  const source = new URLSearchParams(search).get(SOURCE_PARAM);

  return source !== null && SOURCES.includes(source)
    ? (source as ResultSource)
    : null;
};

/**
 * Read a scan back out of the result page's fragment (`location.hash`,
 * with or without its `#`). `null` when it names no scan: the page was
 * opened bare, or the address was cut short.
 */
export const readResult = (hash: string): ScanRef | null => {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const text = params.get('text');
  if (!text) return null;

  return { text, format: params.get('format') || QR_FORMAT };
};
