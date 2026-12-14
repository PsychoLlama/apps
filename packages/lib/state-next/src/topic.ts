import { untrack } from 'solid-js';
import {
  task,
  withTeardown,
  type Mode,
  type Plan,
  type Task,
  type ValueOf,
  type WithTeardown,
} from '@lib/effects-next';
import { InvalidTopicError } from './errors';

declare const TOPIC: unique symbol;

/**
 * Sends an event to every commit subscribed to its topic. The function's
 * identity is the topic.
 */
export interface Publish<Args extends readonly unknown[]> {
  (...args: Args): void;

  // Phantom. Keeps arbitrary functions from passing as topics.
  readonly [TOPIC]: Args;
}

/**
 * A plan that produces a publisher: a topic, or a command. The
 * publisher's channel closes with the plan.
 */
export type Topic<
  Args extends readonly unknown[],
  PlanMode extends Mode = Mode,
> = Plan<void, Publish<Args>, PlanMode>;

/**
 * The arguments a topic's events carry, such as
 * `TopicValues<typeof $send>`.
 *
 * @internal
 */
export type TopicValues<Subject> =
  ValueOf<Subject> extends Publish<infer Args> ? Args : never;

type Subscriber = (...args: readonly unknown[]) => void;

// The bus. Each live topic owns its subscribers, by its publisher.
const channels = new WeakMap<object, Set<Subscriber>>();

/**
 * Define a topic. Holding the plan opens its channel, and extensions
 * subscribe to it with `defineExtension`.
 *
 * Solid collects the writes of every commit an event reaches and applies
 * them together at the next flush.
 */
export const defineTopic = <Args extends readonly unknown[]>(): Task<
  void,
  Publish<Args>,
  'sync'
> =>
  task(() => {
    const subscribers = new Set<Subscriber>();

    // Untracked, so what a subscriber reads never becomes a dependency
    // of whatever published.
    const publish = (...args: Args): void => {
      untrack(() => {
        for (const notify of subscribers) notify(...args);
      });
    };

    channels.set(publish, subscribers);
    return withTeardown(publish as Publish<Args>, (): void => {
      channels.delete(publish);
    });
  });

/**
 * Work for a task that subscribes `commit` to a publisher for as long as
 * the task's node lives. The task takes a gathered list: the publisher
 * first, then whatever else `commit` is to be given. `commit` is called
 * once with the rest, and returns what handles each event. The task
 * produces what `select` picks from the publisher.
 *
 * @internal
 */
export const subscribe =
  <Args extends readonly unknown[], Rest extends readonly unknown[], Selected>(
    commit: (...rest: Rest) => (...args: Args) => void,
    select: (publish: Publish<Args>) => Selected,
  ) =>
  ([publish, ...rest]: readonly [Publish<Args>, ...Rest]): WithTeardown<
    Selected,
    void
  > => {
    const subscribers = channels.get(publish);
    if (!subscribers) throw new InvalidTopicError();

    // Only ever called with this publisher's arguments.
    const notify = commit(...rest) as Subscriber;
    subscribers.add(notify);

    return withTeardown(select(publish), (): void => {
      subscribers.delete(notify);
    });
  };
