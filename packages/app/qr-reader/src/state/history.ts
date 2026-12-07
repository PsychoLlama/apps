import { defineCell, defineCommand } from '@lib/state';

/** Whether the "clear history?" question is showing. */
export const $clearAsked = defineCell(() => false);

/** Clearing the history was asked about, or the question was put away. */
export const $clearAskedChanged = defineCommand(
  [$clearAsked],
  ([, setClearAsked]) =>
    (asked: boolean) => {
      setClearAsked(asked);
    },
);
