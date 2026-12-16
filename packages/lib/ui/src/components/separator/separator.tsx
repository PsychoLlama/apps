/**
 * Separator component.
 *
 * Ported from Radix UI Themes Separator. Deviations:
 * - Renders an `<hr>` so the implicit `role="separator"` and the
 *   `aria-orientation` default come from the platform.
 * - `size` and `orientation` are static — no responsive object props.
 * - `decorative` is required, not defaulted, so accessibility intent is
 *   declared at the call site.
 * - No `asChild`; Separator owns its tag.
 *
 * @see https://www.radix-ui.com/themes/docs/components/separator
 */

import { type Component, omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
import * as css from './separator.css';

type Orientation = 'horizontal' | 'vertical';
type Size = 1 | 2 | 3 | 4;
type Color = 'accent' | 'neutral' | 'danger' | 'warning' | 'success';

export interface SeparatorProps
  extends
    MarginProps,
    TestIdProps,
    Omit<
      JSX.HTMLAttributes<HTMLHRElement>,
      'role' | 'aria-orientation' | 'children'
    > {
  /** Axis along which the separator is drawn. @default 'horizontal' */
  orientation?: Orientation;

  /** Length along the major axis. `4` stretches to fill. @default 1 */
  size?: Size;

  /** Semantic color drawn at alpha step 6. @default 'neutral' */
  color?: Color;

  /**
   * Marks the separator as decorative. Decorative separators are removed
   * from the accessibility tree.
   */
  decorative: boolean;
}

/** What `Separator` fills in unless told otherwise. */
const DEFAULTS = {
  orientation: 'horizontal',
  size: 1,
  color: 'neutral',
} satisfies Partial<SeparatorProps>;

/** Visual divider between sibling content. */
const Separator: Component<SeparatorProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'orientation',
    'size',
    'color',
    'decorative',
    'class',
  );

  const className = () => [
    resolveMarginClasses(props),
    css.base,
    css.orientation[props.orientation],
    css.size[props.orientation][props.size],
    css.color[props.color],
    props.class,
  ];

  return (
    <hr
      class={className()}
      data-testid={props.testId}
      role={props.decorative ? 'none' : undefined}
      aria-orientation={
        !props.decorative && props.orientation === 'vertical'
          ? 'vertical'
          : undefined
      }
      {...rest}
    />
  );
};

export default Separator;
