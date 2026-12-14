/**
 * A conditional map of class names: each key is applied while its value is
 * truthy. A key may hold several space-separated names.
 */
type ClassMap = Readonly<Record<string, boolean | undefined>>;

/**
 * Anything `clx` knows how to fold into a class string. It matches what
 * Solid 2 accepts for the `class` attribute, so a component can forward
 * `props.class` without narrowing it: class names, conditional maps, and
 * lists of either, nested to any depth.
 *
 * Falsy values and `true` are skipped, so `cond && cls` works anywhere.
 * `0` is skipped too, where Solid would render it: a length or count guard
 * (`items.length && cls`) must not leak a stray `"0"` class. Other numbers
 * are rendered as written.
 */
export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassMap
  | readonly ClassValue[];

/**
 * Joins class names into a single string, skipping anything falsy.
 *
 * ```ts
 * clx(css.base, isActive() && css.active, props.class);
 * ```
 */
export const clx = (value: ClassValue, ...rest: ClassValue[]): string =>
  rest.reduce(append, append('', value));

// Folds one argument into the result string. Split out so the first argument,
// the rest, and nested lists share a code path.
const append = (result: string, value: ClassValue): string => {
  if (!value || value === true) return result;

  if (typeof value === 'string') return join(result, value);
  if (typeof value === 'number') return join(result, String(value));
  if (isList(value)) return value.reduce(append, result);

  return Object.keys(value).reduce(
    (names, name) => (value[name] ? join(names, name) : names),
    result,
  );
};

// `Array.isArray` narrows to `any[]`, which loses the readonly list type.
const isList = (
  value: ClassMap | readonly ClassValue[],
): value is readonly ClassValue[] => Array.isArray(value);

// Concatenates directly rather than collecting into an array to join, so the
// only allocations are the strings themselves. The separator is conditional
// because a leading space would otherwise need trimming off the result.
const join = (result: string, name: string): string =>
  result ? `${result} ${name}` : name;
