/**
 * Link component.
 *
 * Ported from Radix UI Themes Link. Renders a link the router handles,
 * for client-side routing, or a native `<a>` it leaves alone for the
 * schemes it can't resolve (`mailto:`, `tel:`, `sms:`, `blob:`).
 * Inferred from `href` by default; override with `native`. Only supports
 * accent and neutral colors.
 *
 * @see https://www.radix-ui.com/themes/docs/components/link
 */

import { RouterLink, type RouterLinkProps } from '@lib/solid-compat/router';
import type { FontWeight, TypeScale } from '@lib/design';
import clx from '@lib/classnames';
import { omit } from 'solid-js';
import { dynamic, type JSX } from '@solidjs/web';
import { defaults } from '../_internal/defaults';
import {
  type MarginProps,
  marginPropKeys,
  resolveMarginClasses,
} from '../../props/margin';
import {
  type NativeProps,
  nativePropKeys,
  resolveNative,
  resolveNativeRel,
  resolveRouterHref,
} from '../../props/native';
import {
  type TrimProps,
  trimPropKeys,
  resolveTrimClass,
} from '../../props/trim';
import {
  type TruncateProps,
  truncatePropKeys,
  resolveTruncateClass,
} from '../../props/truncate';
import {
  type WrapProps,
  wrapPropKeys,
  resolveWrapClass,
} from '../../props/wrap';
import {
  type SelectableProps,
  selectablePropKeys,
  resolveSelectableClass,
} from '../../props/selectable';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import * as css from './link.css';

type LinkColor = 'accent' | 'neutral';
type Underline = 'auto' | 'always' | 'hover' | 'none';

export interface LinkProps
  extends
    MarginProps,
    TrimProps,
    TruncateProps,
    WrapProps,
    SelectableProps,
    SkeletonProps,
    NativeProps,
    RequiredTestIdProps,
    RouterLinkProps {
  /** Visual size on a 1–9 scale. Inherits from parent when omitted. */
  size?: TypeScale;

  /** Font weight. */
  weight?: FontWeight;

  /** Underline behavior. @default 'auto' */
  underline?: Underline;

  /** Semantic color. @default 'accent' */
  color?: LinkColor;

  /** Use high-contrast text for stronger emphasis. @default false */
  highContrast?: boolean;

  /**
   * Allow the reader to select the link text. A link doubles as a click
   * target, so it stays out of selection unless opted in. @default false
   */
  selectable?: boolean;
}

/** Inline navigation link for in-app routing. */
const Link = (rawProps: LinkProps): JSX.Element => {
  const props = defaults(rawProps, {
    underline: 'auto',
    color: 'accent',
    highContrast: false,
    selectable: false,
  });
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'size',
    'weight',
    'underline',
    'color',
    'highContrast',
    'class',
    'children',

    // Resolved below, and written after the spread.
    'href',
    'rel',
    ...nativePropKeys,
    ...trimPropKeys,
    ...truncatePropKeys,
    ...wrapPropKeys,
    ...selectablePropKeys,
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const contrast = () => (props.highContrast ? 'high' : 'normal');

  const native = () => resolveNative(props.native, props.href);
  const href = () => (native() ? props.href : resolveRouterHref(props.href));

  // A router link with its `href` taken away has nowhere to go, and
  // router 1's link throws without one.
  const Tag = dynamic(() =>
    native() || href() === undefined ? 'a' : RouterLink,
  );

  const autoAlways = () =>
    props.underline === 'auto' &&
    (props.highContrast || props.color === 'neutral');

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.base,
      props.size && css.size[props.size],
      props.weight && css.weight[props.weight],
      css.color[props.color][contrast()],
      css.underline[props.underline],
      autoAlways() && css.underlineAutoAlways,
      resolveTrimClass(props),
      !props.truncate && resolveWrapClass(props),
      resolveTruncateClass(props),
      resolveSelectableClass(props),
      skeletonClass(),
      props.class,
    );

  return (
    <Tag
      class={className()}
      data-testid={props.testId}
      {...skeletonProps}
      href={href()}
      rel={resolveNativeRel(native(), props.rel)}
    >
      {props.children}
    </Tag>
  );
};

export default Link;
