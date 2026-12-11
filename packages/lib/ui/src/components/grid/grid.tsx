import { Dynamic } from 'solid-js/web';
import type { JSX } from 'solid-js';
import type { SpaceScale } from '@lib/design';
import clx from '@lib/classnames';
import { omit } from '@lib/solid-compat';
import {
  boxPropKeys,
  resolveBoxClasses,
  type BoxBaseProps,
} from '../../props/box';
import {
  type HtmlBoxTag,
  type PolymorphicProps,
} from '../../props/polymorphic';
import { useSkeleton } from '../../props/skeleton';
import * as css from './grid.css';

/** Grid-specific layout props, independent of the target element. */
interface GridOwnProps {
  /** Number of equal-width columns. */
  columns?: 1 | 2 | 3 | 4 | 5 | 6;

  /** Number of equal-height rows. */
  rows?: 1 | 2 | 3 | 4 | 5 | 6;

  /** Vertical alignment of grid items within their cells. */
  align?: 'start' | 'center' | 'end' | 'stretch';

  /** Horizontal alignment of grid items within their cells. */
  justify?: 'start' | 'center' | 'end' | 'stretch';

  /** Uniform spacing between rows and columns. */
  gap?: SpaceScale;

  /** Horizontal spacing between columns. Overrides `gap` on the inline axis. */
  gapX?: SpaceScale;

  /** Vertical spacing between rows. Overrides `gap` on the block axis. */
  gapY?: SpaceScale;
}

/** Grid props for a specific element tag. */
export type GridProps<T extends HtmlBoxTag> = PolymorphicProps<
  T,
  GridOwnProps & BoxBaseProps
>;

const gridOwnPropKeys = [
  'columns',
  'rows',
  'align',
  'justify',
  'gap',
  'gapX',
  'gapY',
] as const;

/** CSS Grid layout container with column, row, alignment, and gap controls. */
function Grid<const T extends HtmlBoxTag>(props: GridProps<T>): JSX.Element;
function Grid(
  props: { as: HtmlBoxTag } & GridOwnProps &
    BoxBaseProps &
    JSX.HTMLAttributes<HTMLElement>,
) {
  const rest = omit(props, ...gridOwnPropKeys, ...boxPropKeys);
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveBoxClasses(props),
      css.base,
      props.columns && css.columns[props.columns],
      props.rows && css.rows[props.rows],
      props.align && css.align[props.align],
      props.justify && css.justify[props.justify],
      props.gap && css.gap[props.gap],
      props.gapX && css.gapX[props.gapX],
      props.gapY && css.gapY[props.gapY],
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

export default Grid;
