import { Dynamic } from 'solid-js/web';
import type { JSX } from 'solid-js';
import clx from '@lib/classnames';
import { omit } from '@lib/solid-compat';
import {
  boxPropKeys,
  resolveBoxClasses,
  type BoxBaseProps,
} from '../../props/box';
import {
  flexPropKeys,
  resolveFlexClasses,
  type FlexProps as FlexOwnProps,
} from '../../props/flex';
import {
  type HtmlBoxTag,
  type PolymorphicProps,
} from '../../props/polymorphic';
import { useSkeleton } from '../../props/skeleton';

/** Flex props for a specific element tag. */
export type FlexProps<T extends HtmlBoxTag> = PolymorphicProps<
  T,
  FlexOwnProps & BoxBaseProps
>;

/** Flexbox layout container with direction, alignment, wrapping, and gap controls. */
function Flex<const T extends HtmlBoxTag>(props: FlexProps<T>): JSX.Element;
function Flex(
  props: { as: HtmlBoxTag } & FlexOwnProps &
    BoxBaseProps &
    JSX.HTMLAttributes<HTMLElement>,
) {
  const rest = omit(props, ...flexPropKeys, ...boxPropKeys);
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveBoxClasses(props),
      resolveFlexClasses(props),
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

export default Flex;
