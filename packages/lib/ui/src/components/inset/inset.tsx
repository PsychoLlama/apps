/**
 * Inset component.
 *
 * Ported from Radix UI Themes Inset. Place inside a `<Card>` to bleed
 * content (typically media) past the card's padding to its edges.
 *
 * @see https://www.radix-ui.com/themes/docs/components/inset
 */

import type { JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import clx from '@lib/classnames';
import { defaults, omit } from '@lib/solid-compat';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import {
  type HtmlBoxTag,
  type PolymorphicProps,
} from '../../props/polymorphic';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
import * as css from './inset.css';

type InsetSide = 'all' | 'x' | 'y' | 'top' | 'bottom' | 'left' | 'right';
type InsetClip = 'border-box' | 'padding-box';

/** Inset-specific layout props, independent of the target element. */
interface InsetOwnProps {
  /** Which sides to break out of. @default 'all' */
  side?: InsetSide;

  /** Overflow clipping region. @default 'border-box' */
  clip?: InsetClip;

  /**
   * Reserve the parent card's padding on the sides that aren't bled,
   * so following content keeps its rhythm. Set false for media that
   * should flow flush into the next element. @default true
   */
  pad?: boolean;
}

/** Inset props for a specific element tag. */
export type InsetProps<T extends HtmlBoxTag> = PolymorphicProps<
  T,
  InsetOwnProps & MarginProps & SkeletonProps & TestIdProps
>;

/** Bleeds content past the parent Card's padding to its edges. */
function Inset<const T extends HtmlBoxTag>(props: InsetProps<T>): JSX.Element;
function Inset(
  rawProps: { as: HtmlBoxTag } & InsetOwnProps &
    MarginProps &
    SkeletonProps &
    TestIdProps &
    JSX.HTMLAttributes<HTMLElement>,
) {
  const props = defaults(rawProps, {
    side: 'all',
    clip: 'border-box',
    pad: true,
  });
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'as',
    'side',
    'clip',
    'pad',
    'class',
    'children',
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.base,
      css.side[props.side],
      css.clip[props.clip],
      props.pad === false && css.padOff,
      skeletonClass(),
      props.class,
    );

  return (
    <Dynamic
      component={props.as}
      class={className()}
      data-testid={props.testId}
      {...skeletonProps}
    >
      {props.children}
    </Dynamic>
  );
}

export default Inset;
