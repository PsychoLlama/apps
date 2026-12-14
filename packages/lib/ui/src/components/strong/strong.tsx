/**
 * Strong component.
 *
 * Ported from Radix UI Themes Strong. Deviations:
 * - No `asChild`. Tag-locked to `<strong>`.
 * - No `truncate` prop. Truncation is a no-op on inline hosts; promote
 *   the parent block to truncate.
 * - No font-style / font-family / font-weight theming knobs. We ship a
 *   single body font, so the upstream font-size-adjust trick (and the
 *   nested-strong font-size guard) is moot.
 *
 * @see https://www.radix-ui.com/themes/docs/components/strong
 */

import type { ParentComponent } from 'solid-js';
import clx from '@lib/classnames';
import { omit, type JSX } from '@lib/solid-compat';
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
  type WrapProps,
  wrapPropKeys,
  resolveWrapClass,
} from '../../props/wrap';
import * as css from './strong.css';

export interface StrongProps
  extends
    MarginProps,
    WrapProps,
    SelectableProps,
    SkeletonProps,
    TestIdProps,
    JSX.HTMLAttributes<HTMLElement> {}

/** Strongly-emphasized inline text. Renders a `<strong>`. */
const Strong: ParentComponent<StrongProps> = (props) => {
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'class',
    'children',
    ...wrapPropKeys,
    ...selectablePropKeys,
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.base,
      resolveWrapClass(props),
      resolveSelectableClass(props),
      skeletonClass(),
      props.class,
    );

  return (
    <strong class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </strong>
  );
};

export default Strong;
