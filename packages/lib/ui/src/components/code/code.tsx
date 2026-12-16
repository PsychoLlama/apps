/**
 * Code component.
 *
 * Ported from Radix UI Themes Code. Deviations:
 * - No `asChild`. Tag-locked to `<code>`. Wrap in `<a>` / `<button>` for
 *   interactive use; the upstream `:hover` recolor lives on those
 *   wrappers and is not reproduced here.
 * - Color is restricted to our five semantic palettes instead of 26
 *   accents.
 * - No `highContrast` prop. Recorded for follow-up; soft/outline already
 *   use the high-contrast text rail.
 *
 * @see https://www.radix-ui.com/themes/docs/components/code
 */

import { type ParentComponent, omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { FontWeight, TypeScale } from '@lib/design';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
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
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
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
import * as css from './code.css';

type Variant = 'solid' | 'soft' | 'outline' | 'ghost';
type Color = 'accent' | 'neutral' | 'danger' | 'warning' | 'success';

export interface CodeProps
  extends
    MarginProps,
    TruncateProps,
    WrapProps,
    SelectableProps,
    SkeletonProps,
    TestIdProps,
    JSX.HTMLAttributes<HTMLElement> {
  /** Visual size on a 1–9 scale. Inherits font-size from the parent when omitted. */
  size?: TypeScale;

  /** Visual treatment. @default 'soft' */
  variant?: Variant;

  /** Semantic color. @default 'accent' */
  color?: Color;

  /** Font weight. */
  weight?: FontWeight;
}

/** What `Code` fills in unless told otherwise. */
const DEFAULTS = {
  variant: 'soft',
  color: 'accent',
} satisfies Partial<CodeProps>;

/** Inline monospace snippet — names, identifiers, short literals. */
const Code: ParentComponent<CodeProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'size',
    'variant',
    'color',
    'weight',
    'class',
    'children',
    ...truncatePropKeys,
    ...wrapPropKeys,
    ...selectablePropKeys,
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () => [
    resolveMarginClasses(props),
    css.base,
    props.size && css.size[props.size],
    css.variantColor[props.variant][props.color],
    props.weight && css.weight[props.weight],
    !props.truncate && resolveWrapClass(props),
    resolveTruncateClass(props),
    resolveSelectableClass(props),
    skeletonClass(),
    props.class,
  ];

  return (
    <code class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </code>
  );
};

export default Code;
