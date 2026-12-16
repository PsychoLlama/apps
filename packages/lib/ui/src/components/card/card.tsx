/**
 * Card component.
 *
 * Ported from Radix UI Themes Card. Polymorphic via `as`; widens
 * `HtmlBoxTag` with the interactive text tags `a` and `label` so cards
 * can serve as the click target. Pairs with `<Inset>` for content that
 * breaks out of the card's padding.
 *
 * @see https://www.radix-ui.com/themes/docs/components/card
 */

import { isStatic, omit, merge } from 'solid-js';
import { dynamic, type JSX } from '@solidjs/web';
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
import * as css from './card.css';

type CardSize = 1 | 2 | 3 | 4 | 5;
type CardVariant = 'surface' | 'classic' | 'ghost';

/** Tags Card may render as. */
export type CardTag = HtmlBoxTag | 'a' | 'button' | 'label';

/** Card-specific layout props, independent of the target element. */
interface CardOwnProps {
  /** Visual size on a 1–5 scale. @default 1 */
  size?: CardSize;

  /** Visual treatment. @default 'surface' */
  variant?: CardVariant;
}

/** Card props for a specific element tag. */
export type CardProps<T extends CardTag> = PolymorphicProps<
  T,
  CardOwnProps & MarginProps & SkeletonProps & TestIdProps
>;

const interactiveTags = new Set<CardTag>(['a', 'button', 'label']);

/** What `Card` fills in unless told otherwise. */
const DEFAULTS = {
  size: 1,
  variant: 'surface',
} satisfies Partial<CardOwnProps>;

/** Surface container with consistent padding, border, and elevation. */
function Card<const T extends CardTag>(props: CardProps<T>): JSX.Element;
function Card(
  rawProps: { as: CardTag } & CardOwnProps &
    MarginProps &
    SkeletonProps &
    TestIdProps &
    JSX.HTMLAttributes<HTMLElement>,
) {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'as',
    'size',
    'variant',
    'class',
    'children',
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () => [
    resolveMarginClasses(props),
    css.base,
    css.size[props.size],
    css.variant[props.variant],
    interactiveTags.has(props.as) && css.interactive,
    skeletonClass(),
    props.class,
  ];

  const Tag = dynamic(() => rawProps.as, { static: isStatic(rawProps, 'as') });

  return (
    <Tag class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </Tag>
  );
}

export default Card;
