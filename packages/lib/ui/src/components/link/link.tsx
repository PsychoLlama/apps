/**
 * Link component.
 *
 * Ported from Radix UI Themes Link. Renders `<A>` from `@solidjs/router`
 * for client-side routing, or a native `<a>` for the schemes the router
 * would otherwise mangle into in-app paths (`mailto:`, `tel:`, `sms:`,
 * `blob:`). Inferred from `href` by default; override with `native`. Only
 * supports accent and neutral colors.
 *
 * @see https://www.radix-ui.com/themes/docs/components/link
 */

import { A, type AnchorProps } from '@solidjs/router';
import { Dynamic } from 'solid-js/web';
import type { ParentComponent } from 'solid-js';
import type { FontWeight, TypeScale } from '@lib/design';
import clx from '@lib/classnames';
import { defaults, omit } from '@lib/solid-compat';
import {
  type MarginProps,
  marginPropKeys,
  resolveMarginClasses,
} from '../../props/margin';
import {
  type NativeProps,
  nativePropKeys,
  resolveNative,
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
    AnchorProps {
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
const Link: ParentComponent<LinkProps> = (rawProps) => {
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

export default Link;
