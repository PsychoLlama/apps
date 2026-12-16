/**
 * Button-styled anchor the router handles. Renders a native `<a>` it
 * leaves alone for the schemes it can't resolve; inferred from `href` by
 * default, or override with `native`. See {@link LinkButtonProps.native}.
 */

import clx from '@lib/classnames';
import { omit } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { defaults } from '../_internal/defaults';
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
  type AnchorProps,
  type NativeProps,
  nativePropKeys,
  resolveNative,
  resolveNativeRel,
  resolveRouterHref,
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
const LinkButton = (rawProps: LinkButtonProps): JSX.Element => {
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

    // Resolved below, and written after the spread.
    'href',
    'rel',
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const native = () => resolveNative(props.native, props.href);
  const href = () => (native() ? props.href : resolveRouterHref(props.href));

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
    <a
      class={className()}
      data-testid={props.testId}
      {...skeletonProps}
      href={href()}
      rel={resolveNativeRel(native(), props.rel)}
    >
      {props.children}
    </a>
  );
};

export default LinkButton;
