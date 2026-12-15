import { gather, seq, task, type ValueOf } from '@lib/effects-next';
import { createLogger } from '@lib/observability';
import { defineCommand, defineStore } from '@lib/state-next';
import type { Navigator } from '@solidjs/router';
import { requestCompose, requestEncode } from '../decoder/connection';
import { $decoder } from '../decoder/decoder';
import { $recordCode } from '../history/history';
import { QR_FORMAT, resultHref } from '../viewer/address';
import { CODE_KINDS, emptyValues, formContent, type CodeKind } from './forms';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/**
 * The generator's form as it stands. Lives in memory only: it survives a
 * trip to the result page and back, and is gone on reload.
 */
export interface DraftState {
  /** The kind of code being made. */
  kind: CodeKind;

  /**
   * What's typed into each kind's form, by field name. Every kind keeps
   * its own, so switching kinds and back loses nothing.
   */
  values: Record<CodeKind, Record<string, string>>;

  /**
   * Whether the last attempt was refused for holding more than a QR code
   * can. Cleared by the next edit.
   */
  tooLong: boolean;

  /** Whether a code is being generated right now. */
  generating: boolean;
}

/** The generator's form. Held by the app root, so it outlives the page. */
export const $draft = defineStore<DraftState>(() => ({
  kind: 'url',
  values: Object.fromEntries(
    CODE_KINDS.map((kind) => [kind, emptyValues(kind)]),
  ) as DraftState['values'],
  tooLong: false,
  generating: false,
}));

/** Another kind of code was picked. */
export const $draftKindChanged = defineCommand(
  [$draft],
  ([, write]) =>
    (kind: CodeKind) => {
      write((draft) => {
        draft.kind = kind;
        draft.tooLong = false;
      });
    },
);

/** A field of the form being shown was edited. */
export const $draftFieldChanged = defineCommand(
  [$draft],
  ([, write]) =>
    (name: string, value: string) => {
      write((draft) => {
        draft.values[draft.kind][name] = value;
        draft.tooLong = false;
      });
    },
);

/** The draft was refused: it holds more than a QR code can. */
export const $draftRefused = defineCommand([$draft], ([, write]) => () => {
  write((draft) => {
    draft.tooLong = true;
  });
});

/** A code started or stopped being generated. */
const $generatingChanged = defineCommand(
  [$draft],
  ([, write]) =>
    (generating: boolean) => {
      write((draft) => {
        draft.generating = generating;
      });
    },
);

const inputs = gather([
  $decoder,
  $draft,
  $draftRefused,
  $recordCode,
  $generatingChanged,
]);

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
export const $generateCode = seq([
  inputs,
  task(
    ([connection, draft, draftRefused, recordCode, generatingChanged]: ValueOf<
      typeof inputs
    >) =>
      async (navigate: Navigator): Promise<void> => {
        const { kind } = draft;
        const content = formContent(kind, draft.values[kind]);
        generatingChanged(true);

        try {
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
        } finally {
          generatingChanged(false);
        }
      },
  ),
]);
