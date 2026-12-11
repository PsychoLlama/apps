import { Dynamic } from 'solid-js/web';
import type { JSX } from 'solid-js';
import type { TypeScale, FontWeight, TextColor } from '@lib/design';
import clx from '@lib/classnames';
import { omit } from '@lib/solid-compat';
import {
  type HtmlTextTag,
  type PolymorphicProps,
} from '../../props/polymorphic';
import {
  type MarginProps,
  marginPropKeys,
  resolveMarginClasses,
} from '../../props/margin';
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
  type RequiredSelectableProps,
  selectablePropKeys,
  resolveSelectableClass,
} from '../../props/selectable';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
import * as css from './text.css';

/** Text-specific props, independent of the rendered element. */
interface TextOwnProps {
  /**
   * Visual size on a 1–9 scale. Omit to inherit font-size, line-height,
   * and letter-spacing from the nearest sized ancestor — useful for inline
   * `<Text as="span">` inside a sized parent.
   */
  size?: TypeScale;

  /** Font weight. */
  weight?: FontWeight;

  /** Text alignment. */
  align?: 'left' | 'center' | 'right';

  /** Text color emphasis. High contrast for primary content, low for secondary. */
  color?: TextColor;
}

/** Text props for a specific element tag. */
export type TextProps<T extends HtmlTextTag> = PolymorphicProps<
  T,
  TextOwnProps &
    TrimProps &
    TruncateProps &
    WrapProps &
    MarginProps &
    RequiredSelectableProps &
    SkeletonProps &
    TestIdProps
>;

/** General-purpose text component for body copy, labels, and inline text. */
function Text<const T extends HtmlTextTag>(props: TextProps<T>): JSX.Element;
function Text(
  props: { as: HtmlTextTag } & TextOwnProps &
    TrimProps &
    TruncateProps &
    WrapProps &
    MarginProps &
    RequiredSelectableProps &
    SkeletonProps &
    TestIdProps &
    JSX.HTMLAttributes<HTMLElement>,
) {
  const rest = omit(
    props,
    'as',
    'size',
    'weight',
    'align',
    'color',
    'class',
    'children',
    ...trimPropKeys,
    ...truncatePropKeys,
    ...wrapPropKeys,
    ...marginPropKeys,
    ...selectablePropKeys,
    ...skeletonPropKeys,
    ...testIdPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      css.base,
      props.size && css.size[props.size],
      props.weight && css.weight[props.weight],
      props.align && css.align[props.align],
      props.color && css.color[props.color],
      resolveTrimClass(props),
      !props.truncate && resolveWrapClass(props),
      resolveTruncateClass(props),
      resolveSelectableClass(props),
      skeletonClass(),
      resolveMarginClasses(props),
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

export default Text;
