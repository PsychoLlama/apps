/**
 * Link component.
 *
 * Ported from Radix UI Themes Link. Renders an `<a>`, which the router
 * picks up for client-side routing when it points inside the app. Only
 * supports accent and neutral colors.
 *
 * @see https://www.radix-ui.com/themes/docs/components/link
 */

import type { FontWeight, TypeScale } from '@lib/design';
import { omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
import {
  type MarginProps,
  marginPropKeys,
  resolveMarginClasses,
} from '../../props/margin';
import { type AnchorProps, resolveHref } from '../../props/anchor';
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

/** What `Link` fills in unless told otherwise. */
const DEFAULTS = {
  underline: 'auto',
  color: 'accent',
  highContrast: false,
  selectable: false,
} satisfies Partial<LinkProps>;

/** Inline navigation link for in-app routing. */
const Link = (rawProps: LinkProps): JSX.Element => {
  const props = merge(DEFAULTS, rawProps);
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

    // Checked below, and written after the spread.
    'href',
    ...trimPropKeys,
    ...truncatePropKeys,
    ...wrapPropKeys,
    ...selectablePropKeys,
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const contrast = () => (props.highContrast ? 'high' : 'normal');

  const autoAlways = () =>
    props.underline === 'auto' &&
    (props.highContrast || props.color === 'neutral');

  const className = () => [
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

export default Link;
