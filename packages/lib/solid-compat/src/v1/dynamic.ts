import {
  createComponent,
  mergeProps,
  type Component,
  type ComponentProps,
  type ValidComponent,
} from 'solid-js';
import { Dynamic } from 'solid-js/web';

/**
 * A component from a reactive source: a tag name or a component, which
 * may change over time. Solid 2's replacement for `<Dynamic>`, which it
 * deprecates. Create it once per component instance.
 *
 * ```tsx
 * const Tag = dynamic(() => props.as);
 * return <Tag class={css.root} />;
 * ```
 */
export const dynamic =
  <Tag extends ValidComponent>(
    source: () => Tag | null | undefined | false,
  ): Component<ComponentProps<Tag>> =>
  (props) =>
    createComponent(
      Dynamic,
      mergeProps(props, {
        get component() {
          return source() || undefined;
        },
      }),
    );
