import { collect } from '@lib/effects';
import { createLogger } from '@lib/observability';
import type { Navigator } from '@solidjs/router';
import { formContent } from '../generate/forms';
import { requestCompose, requestEncode } from '../features/decoder/connection';
import { QR_FORMAT, resultHref } from '../features/viewer/address';
import { $draft, $draftRefused } from '../state';
import { $decoder } from '../features/decoder/decoder';
import { $recordCode } from '../features/history/history';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * Turn the generator's form into a code:
 *
 * 1. Have the worker spell the code's text from the form's content.
 * 2. Check that a QR code can hold it. One that can't is refused, which
 *    the form reports, and nothing else happens.
 * 3. Add the code to the history. Not awaited: the result shows whether
 *    or not the write lands.
 * 4. Go to the result page, which draws it.
 *
 * Takes the router's navigator from the caller. Rejects only if the
 * content can't be written at all, which the form's own checks rule out.
 *
 * Logs the kind of code, never its contents.
 */
export const $generateCode = collect(
  [$decoder, $draft, $draftRefused, $recordCode],
  (connection, draft, draftRefused, recordCode) =>
    async (navigate: Navigator): Promise<void> => {
      const { kind } = draft;
      const content = formContent(kind, draft.values[kind]);
      const code = {
        text: await requestCompose(connection, content),
        format: QR_FORMAT,
      };

      try {
        await requestEncode(connection, code.text);
      } catch {
        logger.warn('Refused a code too long to generate.', { kind });
        draftRefused();
        return;
      }

      void recordCode({ origin: 'generated', ...code });

      logger.info('Generated a code.', { kind });
      navigate(resultHref(code, 'generate'));
    },
);
