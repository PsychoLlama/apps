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

/** The result page's route. */
const RESULT_PATH = '/result';

/** The symbology assumed when the address names none. */
const DEFAULT_FORMAT = 'QR_CODE';

/**
 * The address of a scan's result page. The format is left out when it's
 * the default, which keeps the common address down to the text.
 */
export const resultHref = (scan: ScanRef): string => {
  const params = new URLSearchParams({ text: scan.text });
  if (scan.format !== DEFAULT_FORMAT) params.set('format', scan.format);

  return `${RESULT_PATH}#${params.toString()}`;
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

  return { text, format: params.get('format') || DEFAULT_FORMAT };
};
