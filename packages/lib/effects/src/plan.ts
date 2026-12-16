import type { Constant } from './nodes/constant';
import type { Gather } from './nodes/gather';
import type { Sequence } from './nodes/sequence';
import type { Task } from './nodes/task';

declare const TYPES: unique symbol;

/**
 * Whether a plan's value is there at once (`sync`) or may take time
 * (`async`). Inferred from the work a plan describes, never declared.
 */
export type Mode = 'sync' | 'async';

/**
 * What a plan takes, what it produces, and how soon, carried in its type.
 * Never present at runtime.
 */
export interface Typed<Input, Value, PlanMode extends Mode = Mode> {
  readonly [TYPES]?: {
    readonly take: (input: Input) => void;
    readonly give: Value;
    readonly mode: PlanMode;
  };
}

/**
 * A description of work: what to produce, and from what. A plan is inert
 * data. Requesting it from a graph is what makes a node.
 *
 * A plan that takes no input (`Plan<void, …>`) is complete, and is what a
 * consumer asks for.
 */
export type Plan<Input, Value, PlanMode extends Mode = Mode> =
  | Task<Input, Value, PlanMode>
  | Constant<Value>
  | Sequence<Input, Value, PlanMode>
  | Gather<Input, Value, PlanMode>;

/** Any plan, whatever it takes and produces. */
export type AnyPlan = Plan<never, unknown>;

/** The input a plan takes. */
export type InputOf<Subject> = [Subject] extends [Typed<infer Input, unknown>]
  ? Input
  : never;

/** The value a plan produces. */
export type ValueOf<Subject> =
  Subject extends Typed<never, infer Value> ? Value : never;

/** Whether a plan's value is there at once. */
export type ModeOf<Subject> =
  Subject extends Typed<never, unknown, infer PlanMode> ? PlanMode : never;

/** Whether one plan always waits, never waits, or may do either. */
type Waits<Subject> = Subject extends unknown
  ? [ModeOf<Subject>] extends ['async']
    ? 'always'
    : [ModeOf<Subject>] extends ['sync']
      ? 'never'
      : 'sometimes'
  : never;

/**
 * The mode of several plans taken together: `async` if any of them
 * always waits, `sync` if none ever does, and either otherwise.
 */
export type ModeOfAll<Plans extends readonly AnyPlan[]> =
  'always' extends Waits<Plans[number]>
    ? 'async'
    : 'sometimes' extends Waits<Plans[number]>
      ? Mode
      : 'sync';
