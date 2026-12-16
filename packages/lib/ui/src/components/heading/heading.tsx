import type { TypeScale, FontWeight, TextColor } from '@lib/design';
import { isStatic, omit, merge } from 'solid-js';
import { dynamic, type JSX } from '@solidjs/web';
import {
  type HtmlHeadingTag,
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
import * as css from './heading.css';

/** Heading-specific props, independent of the rendered element. */
interface HeadingOwnProps {
  /** Visual size on a 1–9 scale, independent of the heading level. @default 6 */
  size?: TypeScale;

  /** Font weight. @default 'bold' */
  weight?: FontWeight;

  /** Text alignment. */
  align?: 'left' | 'center' | 'right';

  /** Text color emphasis. High contrast for primary content, low for secondary. */
  color?: TextColor;
}

/** Heading props for a specific heading level. */
export type HeadingProps<T extends HtmlHeadingTag> = PolymorphicProps<
  T,
  HeadingOwnProps &
    TrimProps &
    TruncateProps &
    WrapProps &
    MarginProps &
    RequiredSelectableProps &
    SkeletonProps &
    TestIdProps
>;

/** What `Heading` fills in unless told otherwise. */
const DEFAULTS = { size: 6, weight: 'bold' } satisfies Partial<HeadingOwnProps>;

/** Semantic heading with size independent of level. Pick the `as` level for document hierarchy and `size` for visual weight. */
function Heading<const T extends HtmlHeadingTag>(
  props: HeadingProps<T>,
): JSX.Element;
function Heading(
  rawProps: { as: HtmlHeadingTag } & HeadingOwnProps &
    TrimProps &
    TruncateProps &
    WrapProps &
    MarginProps &
    RequiredSelectableProps &
    SkeletonProps &
    TestIdProps &
    JSX.HTMLAttributes<HTMLHeadingElement>,
) {
  const props = merge(DEFAULTS, rawProps);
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

  const className = () => [
    css.base,
    css.size[props.size],
    css.weight[props.weight],
    props.align && css.align[props.align],
    props.color && css.color[props.color],
    resolveTrimClass(props),
    !props.truncate && resolveWrapClass(props),
    resolveTruncateClass(props),
    resolveSelectableClass(props),
    skeletonClass(),
    resolveMarginClasses(props),
    props.class,
  ];

  const Tag = dynamic(() => rawProps.as, { static: isStatic(rawProps, 'as') });

  return (
    <Tag class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </Tag>
  );
}

export default Heading;
