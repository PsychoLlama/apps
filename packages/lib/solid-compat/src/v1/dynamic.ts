import {
  createComponent,
  mergeProps,
  type Component,
  type ComponentProps,
  type ValidComponent,
} from 'solid-js';
import { Dynamic } from 'solid-js/web';

/** Options for {@link dynamic}. */
export interface DynamicOptions {
  /**
   * The source cannot change, so Solid 2 renders it with no computation
   * per instance. Solid 1 has no such path: the option is accepted and
   * ignored here, and the source stays tracked.
   */
  static?: boolean;
}

/**
 * A component from a reactive source: a tag name or a component, which
 * may change over time. Solid 2's replacement for `<Dynamic>`, which it
 * deprecates. Create it once per component instance, in the component's
 * body: creating it inside JSX or a memo remounts the element.
 *
 * Pass `static` with {@link isStatic} so a tag written as a literal
 * costs nothing on Solid 2:
 *
 * ```tsx
 * const Tag = dynamic(() => props.as, { static: isStatic(props, 'as') });
 * return <Tag class={css.root} />;
 * ```
 */
export const dynamic: <Tag extends ValidComponent>(
  source: () => Tag | null | undefined | false,
  options?: DynamicOptions,
) => Component<ComponentProps<Tag>> =
  // `options` is declared for parity with Solid 2 and not read. See
  // `DynamicOptions.static`.
  (source) => (props) =>
    createComponent(
      Dynamic,
      mergeProps(props, {
        get component() {
          return source() || undefined;
        },
      }),
    );

/**
 * Whether `props[key]` can never change: on Solid 2, true when the
 * caller wrote a literal (`as="p"`) and false for an expression
 * (`as={tag()}`). Ask it of the props a component was called with, not
 * of a view from `defaults`, whose keys are always dynamic.
 *
 * Solid 1 has nothing to do with the answer, so this half always says
 * `false`.
 */
export const isStatic: (props: object, key: PropertyKey) => boolean = () =>
  false;
