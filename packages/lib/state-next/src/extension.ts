import {
  gather,
  seq,
  task,
  type Mode,
  type ModeOfAll,
  type Plan,
  type ValueOf,
} from '@lib/effects-next';
import { writableCell, type Cell, type WritableCell } from './cell';
import { writableStore, type Store, type WritableStore } from './store';
import { subscribe, type Publish, type Topic } from './topic';

/**
 * A plan a commit can write to: a complete plan that produces a cell or
 * a store.
 */
export type Target = Plan<void, Cell<unknown> | Store<object>>;

/** How a commit sees one target: its value, and the setter for it. */
type Writable<Subject> =
  ValueOf<Subject> extends Cell<infer Value>
    ? WritableCell<Value>
    : ValueOf<Subject> extends Store<infer State>
      ? WritableStore<State>
      : never;

/** How a commit sees each of its targets, position by position. */
export type Writables<Targets extends readonly Target[]> = {
  [Index in keyof Targets]: Writable<Targets[Index]>;
};

/**
 * Takes the writable targets once for each subscription, and returns
 * what responds to each event's arguments.
 */
export type Commit<
  Args extends readonly unknown[],
  Targets extends readonly Target[],
> = (...writables: Writables<Targets>) => (...args: Args) => void;

/**
 * How a commit sees what its targets produced. A step that depends on a
 * cell is given its accessor, and one that depends on a store is given
 * the store.
 */
const writables = <Targets extends readonly Target[]>(
  produced: readonly unknown[],
): Writables<Targets> =>
  // Position by position, which `map` cannot type. Cells are the only
  // targets that arrive as functions.
  produced.map((target) =>
    typeof target === 'function'
      ? writableCell(target as () => unknown)
      : writableStore(target as Store<object>),
  ) as Writables<Targets>;

/**
 * A plan that subscribes `commit` to a topic, with the targets it
 * writes, for as long as the plan is held. It produces what `select`
 * picks from the topic's publisher.
 *
 * The topic is requested before the targets and the subscription after
 * both, so whatever the topic's own plan subscribed is always ahead.
 *
 * @internal
 */
export const subscription = <
  Args extends readonly unknown[],
  const Targets extends readonly Target[],
  TopicMode extends Mode,
  Selected,
>(
  topic: Topic<Args, TopicMode>,
  targets: Targets,
  commit: Commit<Args, Targets>,
  select: (publish: Publish<Args>) => Selected,
): Plan<
  void,
  Selected,
  ModeOfAll<readonly [Topic<Args, TopicMode>, ...Targets]>
> => {
  // The plans are generic here, and `seq` and `gather` check concrete
  // ones, so they are given the widest plans the generics allow.
  const branches: readonly [Topic<Args>, ...Target[]] = [topic, ...targets];

  const subscribed = seq([
    gather(branches),
    task(
      subscribe(
        (...produced: unknown[]) => commit(...writables<Targets>(produced)),
        select,
      ),
    ),
  ]);

  // Only the mode needs vouching: it was lost with the concrete plans.
  return subscribed as Plan<
    void,
    Selected,
    ModeOfAll<readonly [Topic<Args, TopicMode>, ...Targets]>
  >;
};

/**
 * Attach a commit to a topic defined elsewhere, writing your own cells
 * and stores for each of its events. Reach for it to react to another
 * feature's events, such as across a lazy-loading boundary. Holding the
 * plan holds the subscription and its targets.
 */
export const defineExtension = <
  Args extends readonly unknown[],
  const Targets extends readonly Target[],
  TopicMode extends Mode = 'sync',
>(
  topic: Topic<Args, TopicMode>,
  targets: Targets,
  // The arguments come from the topic. A commit that ignores them must
  // not narrow it.
  commit: Commit<NoInfer<Args>, Targets>,
): Plan<void, void, ModeOfAll<readonly [Topic<Args, TopicMode>, ...Targets]>> =>
  subscription(topic, targets, commit, (): void => {});
