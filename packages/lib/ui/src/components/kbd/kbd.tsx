/**
 * Kbd component.
 *
 * Ported from Radix UI Themes Kbd. Deviations:
 * - No `asChild`. Renders an inert `<kbd>`. Wrap in `<a>` / `<button>`
 *   for interactive use; the embossed press effect requires polymorphism
 *   and is unavailable here.
 *
 * @see https://www.radix-ui.com/themes/docs/components/kbd
 */

import { type ParentComponent, omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { TypeScale } from '@lib/design';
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
import * as css from './kbd.css';

type Variant = 'classic' | 'soft';

export interface KbdProps
  extends
    MarginProps,
    SelectableProps,
    SkeletonProps,
    TestIdProps,
    JSX.HTMLAttributes<HTMLElement> {
  /** Visual size on a 1–9 scale. Falls back to 0.75× the parent font-size when omitted. */
  size?: TypeScale;

  /** Visual treatment. @default 'classic' */
  variant?: Variant;

  /**
   * Allow the reader to select the key text. A keycap is UI chrome, not
   * prose, so it stays out of selection even inside selectable copy
   * unless opted in. @default false
   */
  selectable?: boolean;
}

/** What `Kbd` fills in unless told otherwise. */
const DEFAULTS = {
  variant: 'classic',
  selectable: false,
} satisfies Partial<KbdProps>;

/** Inline keyboard input — typically a single key or chord. */
const Kbd: ParentComponent<KbdProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'size',
    'variant',
    'class',
    'children',
    ...selectablePropKeys,
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () => [
    resolveMarginClasses(props),
    css.base,
    css.variant[props.variant],
    props.size && css.size[props.size],
    resolveSelectableClass(props),
    skeletonClass(),
    props.class,
  ];

  return (
    <kbd class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </kbd>
  );
};

export default Kbd;
