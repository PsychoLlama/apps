/** Every way to pick `size` numbers below `limit`, in ascending order. */
export const combinations = (
  limit: number,
  size: number,
  from = 0,
): readonly (readonly number[])[] => {
  if (size === 0) return [[]];

  const picks: (readonly number[])[] = [];
  for (let first = from; first < limit; first += 1) {
    for (const rest of combinations(limit, size - 1, first + 1)) {
      picks.push([first, ...rest]);
    }
  }
  return picks;
};
