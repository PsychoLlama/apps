import type { TeardownError } from './errors';
import type { Graph } from './graph';
import { releaseConstant } from './nodes/constant';
import { releaseGather } from './nodes/gather';
import { releaseSequence } from './nodes/sequence';
import { releaseTask } from './nodes/task';
import type { Node } from './request';

/**
 * Give up one hold on a node. Releasing the last one ends the node: it
 * is torn down, and a later request starts a new one.
 *
 * Returns a promise if ending the node takes time, settled once teardown
 * has finished. Returns nothing if the node lives on or ended at once.
 *
 * A teardown that fails is added to `failures`, never thrown. Whoever
 * releases receives the failures of everything torn down as a result,
 * and they are all in by the time the release has finished.
 */
export const release = (
  graph: Graph,
  node: Node,
  failures: TeardownError[],
): Promise<void> | undefined => {
  switch (node.kind) {
    case 'task':
      return releaseTask(graph, node, failures);
    case 'constant':
      return releaseConstant(graph, node);
    case 'sequence':
      return releaseSequence(graph, node, failures);
    case 'gather':
      return releaseGather(graph, node, failures);
  }
};
