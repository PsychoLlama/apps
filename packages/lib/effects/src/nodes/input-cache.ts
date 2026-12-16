/**
 * Nodes identified by a plan and the input it was applied to. The plan is
 * compared by reference and the input by identity. Two map lookups reach
 * any node.
 */
export type InputCache<Plan, Node> = Map<Plan, Map<unknown, Node>>;

/** The node filed under a plan and input, if there is one. */
export const findNode = <Plan, Node>(
  cache: InputCache<Plan, Node>,
  plan: Plan,
  input: unknown,
): Node | undefined => cache.get(plan)?.get(input);

/** File a node under a plan and input, in place of any already there. */
export const storeNode = <Plan, Node>(
  cache: InputCache<Plan, Node>,
  plan: Plan,
  input: unknown,
  node: Node,
): void => {
  let nodes = cache.get(plan);
  if (!nodes) {
    nodes = new Map<unknown, Node>();
    cache.set(plan, nodes);
  }

  nodes.set(input, node);
};

/**
 * Take a node out from under its plan and input. Does nothing if another
 * node has taken its place since.
 */
export const removeNode = <Plan, Node>(
  cache: InputCache<Plan, Node>,
  plan: Plan,
  input: unknown,
  node: Node,
): void => {
  const nodes = cache.get(plan);
  if (nodes?.get(input) !== node) return;

  nodes.delete(input);
  if (nodes.size === 0) cache.delete(plan);
};
