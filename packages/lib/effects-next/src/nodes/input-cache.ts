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

/** File a node under a plan and input. */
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
