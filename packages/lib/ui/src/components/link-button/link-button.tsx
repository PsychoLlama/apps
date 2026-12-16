/**
 * Button-styled anchor. Renders an `<a>`, which the router picks up for
 * client-side routing when it points inside the app.
 */

import { omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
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
import { type AnchorProps, resolveHref } from '../../props/anchor';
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
    RequiredTestIdProps,
    AnchorProps {}

/** Anchor element styled as a button for navigation actions. */
const LinkButton = (rawProps: LinkButtonProps): JSX.Element => {
  const props = merge(buttonStyleDefaults, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    ...buttonStylePropKeys,
    ...skeletonPropKeys,
    'class',
    'children',

    // Checked below, and written after the spread.
    'href',
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () => [
    resolveMarginClasses(props),
    resolveButtonStyleClasses(
      props.size,
      props.variant,
      props.color,
      props.radius,
    ),
    skeletonClass(),
    props.class,
  ];

  return (
    <a
      class={className()}
      data-testid={props.testId}
      {...skeletonProps}
      href={resolveHref(props.href)}
    >
      {props.children}
    </a>
  );
};

export default LinkButton;
