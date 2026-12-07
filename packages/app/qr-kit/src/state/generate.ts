import { defineCommand, defineStore } from '@lib/state';
import { CODE_KINDS, emptyValues, type CodeKind } from '../generate/forms';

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
}

/** The generator's form. Held by the app root, so it outlives the page. */
export const $draft = defineStore<DraftState>(() => ({
  kind: 'url',
  values: Object.fromEntries(
    CODE_KINDS.map((kind) => [kind, emptyValues(kind)]),
  ) as DraftState['values'],
  tooLong: false,
}));

/** Another kind of code was picked. */
export const $draftKindChanged = defineCommand(
  [$draft],
  (draft) => (kind: CodeKind) => {
    draft.kind = kind;
    draft.tooLong = false;
  },
);

/** A field of the form being shown was edited. */
export const $draftFieldChanged = defineCommand(
  [$draft],
  (draft) => (name: string, value: string) => {
    draft.values[draft.kind][name] = value;
    draft.tooLong = false;
  },
);

/** The draft was refused: it holds more than a QR code can. */
export const $draftRefused = defineCommand([$draft], (draft) => () => {
  draft.tooLong = true;
});
