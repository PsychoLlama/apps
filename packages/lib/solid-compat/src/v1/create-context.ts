import {
  createContext as createSolidContext,
  type Context as SolidContext,
  type FlowComponent,
} from 'solid-js';

/**
 * A context that is its own provider component, as Solid 2's is:
 * `<ThemeContext value={…}>` in place of `<ThemeContext.Provider>`.
 * Still a Solid 1 context underneath, so `useContext` reads it.
 */
export type Context<Value> = SolidContext<Value> &
  FlowComponent<{ value: Value }>;

/**
 * Create a context for sharing a value with the components under its
 * provider. Pass a default for `useContext` to return where there is no
 * provider; use `null` for "none", which reads the same on both
 * versions of Solid.
 *
 * ```tsx
 * const ThemeContext = createContext<Theme | null>(null);
 *
 * <ThemeContext value={theme}>…</ThemeContext>
 * ```
 */
export const createContext = <Value>(defaultValue: Value): Context<Value> => {
  const context = createSolidContext(defaultValue);
  const provide: FlowComponent<{ value: Value }> = (props) =>
    context.Provider(props);

  return Object.assign(provide, context);
};
