import type { ModeOfAll } from '@lib/effects-next';
import { subscription, type Commit, type Target } from './extension';
import { defineTopic, type Topic } from './topic';

/**
 * Define a command: a topic that owns its commit. The plan produces the
 * publisher, so anything holding it can send an event, and extensions
 * can subscribe to it like any topic.
 *
 * The command's commit is subscribed by the plan that produces the
 * publisher, so it always runs before any extension's.
 */
export const defineCommand = <
  const Targets extends readonly Target[],
  Args extends readonly unknown[],
>(
  targets: Targets,
  commit: Commit<Args, Targets>,
): Topic<Args, ModeOfAll<readonly [Topic<Args, 'sync'>, ...Targets]>> =>
  subscription(defineTopic<Args>(), targets, commit, (publish) => publish);
