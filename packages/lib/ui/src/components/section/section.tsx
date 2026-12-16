/**
 * Section component.
 *
 * Ported from Radix UI Themes Section. Tag-locked to `<section>` for
 * landmark semantics. Pads vertically to set page rhythm; pair with
 * `<Container>` to cap horizontal width.
 *
 * Deviations:
 * - Tag-locked (no `as` prop) to preserve the landmark role.
 * - No responsive object props or `display` prop.
 *
 * @see https://www.radix-ui.com/themes/docs/components/section
 */

import { type Component, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { defaults } from '../_internal/defaults';
import clx from '@lib/classnames';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
import * as css from './section.css';

type SectionSize = 1 | 2 | 3 | 4;

/** Section-specific layout props. */
interface SectionOwnProps {
  /** Vertical padding preset. @default 3 */
  size?: SectionSize;
}

/** Section props. */
export type SectionProps = SectionOwnProps &
  MarginProps &
  SkeletonProps &
  TestIdProps &
  JSX.HTMLAttributes<HTMLElement>;

/** Landmark `<section>` with vertical padding for page rhythm. */
const Section: Component<SectionProps> = (rawProps) => {
  const props = defaults(rawProps, { size: 3 });
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'size',
    'class',
    'children',
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.base,
      css.size[props.size],
      skeletonClass(),
      props.class,
    );

  return (
    <section class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </section>
  );
};

export default Section;
