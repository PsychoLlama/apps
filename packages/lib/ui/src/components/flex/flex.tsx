import clx from '@lib/classnames';
import { isStatic, omit } from 'solid-js';
import { dynamic, type JSX } from '@solidjs/web';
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

  const Tag = dynamic(() => props.as, { static: isStatic(props, 'as') });

  return (
    <Tag class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </Tag>
  );
}

export default Flex;
