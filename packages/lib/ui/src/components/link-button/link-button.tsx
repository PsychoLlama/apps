/**
 * Button-styled anchor built on {@link https://docs.solidjs.com/solid-router/reference/components/a | \<A\>}
 * from `@solidjs/router`. Renders a native `<a>` for the schemes the router
 * would otherwise mangle into in-app paths; inferred from `href` by default,
 * or override with `native`. See {@link LinkButtonProps.native}.
 */

import { A, type AnchorProps } from '@solidjs/router';
import { Dynamic } from 'solid-js/web';
import type { ParentComponent } from 'solid-js';
import clx from '@lib/classnames';
import { defaults, omit } from '@lib/solid-compat';
import {
  buttonStyleDefaults,
  buttonStylePropKeys,
  resolveButtonStyleClasses,
  type ButtonStyleProps,
} from '../../props/button';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import {
  type NativeProps,
  nativePropKeys,
  resolveNative,
} from '../../props/native';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';

export interface LinkButtonProps
  extends
    MarginProps,
    ButtonStyleProps,
    SkeletonProps,
    NativeProps,
    RequiredTestIdProps,
    AnchorProps {}

/** Anchor element styled as a button for navigation actions. */
const LinkButton: ParentComponent<LinkButtonProps> = (rawProps) => {
  const props = defaults(rawProps, buttonStyleDefaults);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    ...buttonStylePropKeys,
    ...skeletonPropKeys,
    ...nativePropKeys,
    'class',
    'children',
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const native = () => resolveNative(props.native, props.href);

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
    <Dynamic
      component={native() ? 'a' : A}
      class={className()}
      data-testid={props.testId}
      {...skeletonProps}
    >
      {props.children}
    </Dynamic>
  );
};

export default LinkButton;
