import type { ParentComponent } from 'solid-js';
import clx from '@lib/classnames';
import { defaults, dynamic, omit, type JSX } from '@lib/solid-compat';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import {
  buttonStyleDefaults,
  buttonStylePropKeys,
  resolveButtonStyleClasses,
  type ButtonStyleProps,
} from '../../props/button';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';

interface ButtonOwnProps
  extends ButtonStyleProps, MarginProps, SkeletonProps, RequiredTestIdProps {
  /**
   * Extra class names for the element. A string on both versions of
   * Solid: Solid 2 would also take a list or a map here.
   */
  class?: string;
}

/**
 * Button props. `as` defaults to `'button'`; set it to `'summary'` when
 * using the button inside a `<details>` disclosure so the native toggle
 * semantics survive. When rendering a `<button>`, `type` defaults to
 * `'button'` to avoid accidental form submissions; pass `type="submit"`
 * to opt in.
 */
export type ButtonProps =
  | ({ as?: 'button' } & ButtonOwnProps &
      JSX.ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ as: 'summary' } & ButtonOwnProps & JSX.HTMLAttributes<HTMLElement>);

/** What a button fills in unless told otherwise. */
const DEFAULTS = { as: 'button', ...buttonStyleDefaults } as const;

/** Interactive button for triggering actions. */
const Button: ParentComponent<ButtonProps> = (rawProps) => {
  const props = defaults(rawProps, DEFAULTS);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    ...buttonStylePropKeys,
    ...skeletonPropKeys,
    'as',
    'class',
    'children',
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);
  const Tag = dynamic(() => props.as);

  const className = () =>
    clx(
      resolveMarginClasses(props),
      resolveButtonStyleClasses(
        props.size,
        props.variant,
        props.color,
        props.radius,
      ),
      skeletonClass(),
      props.class,
    );

  return (
    <Tag
      type={props.as === 'button' ? 'button' : undefined}
      class={className()}
      data-testid={props.testId}
      {...skeletonProps}
    >
      {props.children}
    </Tag>
  );
};

export default Button;
