/**
 * Vitest setup file that fails a test when Solid's dev build warns during
 * it. Solid only logs these, so they're easy to miss in a passing run.
 *
 * Never waits for a warning: it checks what has been reported by the time
 * the test and its cleanup are done.
 */

import { OBSERVE, type DiagnosticCode, type DiagnosticEvent } from 'solid-js';
import { afterEach, beforeEach } from 'vitest';
import { assert } from '@lib/assert';

/**
 * Warnings that follow from how the code is written. Left out are those
 * that depend on what async work is in flight, or on speed, since they
 * could come and go between runs. Solid throws most `error` diagnostics
 * itself, so those aren't listed either.
 */
const FATAL: ReadonlySet<DiagnosticCode> = new Set<DiagnosticCode>([
  'FLUSH_IN_EFFECT_CALLBACK',
  'HEAD_TAG_INVALID',
  'INVALID_HTML_NESTING',
  'LOADING_ON_ACCESSOR',
  'LOWERCASE_EVENT_ATTRIBUTE',
  'NO_OWNER_BOUNDARY',
  'NO_OWNER_CLEANUP',
  'NO_OWNER_EFFECT',
  'ON_FLUSH_IN_OWNED_SCOPE',
  'RUN_WITH_ANCESTOR_OWNER',
  'STORE_WRITE_OUTSIDE_SETTER',
  'STRICT_READ_UNTRACKED',
  'UNRECOGNIZED_INSERT_VALUE',
  'UNSCOPED_HOLE_ALLOCATED_IDS',
]);

/** A Solid dev warning, raised as an error from the code that caused it. */
class SolidWarning extends Error {
  override name = 'SolidWarning';

  /** Solid's stable identifier for the rule, e.g. `STRICT_READ_UNTRACKED`. */
  readonly code: DiagnosticCode;

  constructor({ code, message }: DiagnosticEvent) {
    super(message);
    this.code = code;
  }
}

assert(OBSERVE, "Tests must load Solid's dev build to catch its warnings.");

let warnings: SolidWarning[] = [];

// Solid reports as the warning happens, so an error made here has the
// offending code on its stack.
OBSERVE.diagnostics.subscribe((event) => {
  if (FATAL.has(event.code)) warnings.push(new SolidWarning(event));
});

// Whatever was reported between tests belongs to neither.
beforeEach(() => {
  warnings = [];
});

// `afterEach` hooks run last-registered first, so this one follows the
// suite's own, including the testing library's unmount.
afterEach(() => {
  if (warnings.length > 1) {
    throw new AggregateError(warnings, `Solid warned ${warnings.length} times`);
  }

  if (warnings[0]) throw warnings[0];
});
