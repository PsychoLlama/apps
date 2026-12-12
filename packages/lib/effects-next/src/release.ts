import type { Graph } from './graph';
import { releaseConstant } from './nodes/constant';
import { releaseSequence } from './nodes/sequence';
import { releaseTask } from './nodes/task';
import type { Node } from './request';

/**
 * Give up one hold on a node. Releasing the last one ends the node: it
 * is torn down, and a later request starts a new one.
 *
 * Returns a promise if ending the node takes time, settled once teardown
 * has finished. Returns nothing if the node lives on or ended at once.
 */
export const release = (
  graph: Graph,
  node: Node,
): Promise<void> | undefined => {
  switch (node.kind) {
    case 'task':
      return releaseTask(graph, node);
    case 'constant':
      return releaseConstant(graph, node);
    case 'sequence':
      return releaseSequence(graph, node);
  }
};
