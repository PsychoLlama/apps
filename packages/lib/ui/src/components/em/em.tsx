/**
 * Em component.
 *
 * Ported from Radix UI Themes Em. Deviations:
 * - No `asChild`. Tag-locked to `<em>`.
 * - No font-style / font-family / font-weight theming knobs. We ship a
 *   single body font and a fixed italic treatment, so the upstream
 *   font-size-adjust trick (and the nested-em font-size guard) is moot.
 *
 * @see https://www.radix-ui.com/themes/docs/components/em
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
  type TruncateProps,
  truncatePropKeys,
  resolveTruncateClass,
} from '../../props/truncate';
import {
  type WrapProps,
  wrapPropKeys,
  resolveWrapClass,
} from '../../props/wrap';
import * as css from './em.css';

export interface EmProps
  extends
    MarginProps,
    TruncateProps,
    WrapProps,
    SelectableProps,
    SkeletonProps,
    TestIdProps,
    JSX.HTMLAttributes<HTMLElement> {}

/** Stress-emphasized inline text. Renders an `<em>`. */
const Em: ParentComponent<EmProps> = (props) => {
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'class',
    'children',
    ...truncatePropKeys,
    ...wrapPropKeys,
    ...selectablePropKeys,
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.base,
      !props.truncate && resolveWrapClass(props),
      resolveTruncateClass(props),
      resolveSelectableClass(props),
      skeletonClass(),
      props.class,
    );

  return (
    <em class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </em>
  );
};

export default Em;
