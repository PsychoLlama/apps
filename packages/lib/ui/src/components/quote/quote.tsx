/**
 * Quote component.
 *
 * Ported from Radix UI Themes Quote. Deviations:
 * - No `asChild`. Tag-locked to `<q>`. The browser supplies the
 *   surrounding smart quotes via the `quotes` UA stylesheet.
 * - No font-style / font-family / font-weight theming knobs. Italic
 *   inherits metrics from the surrounding text.
 *
 * @see https://www.radix-ui.com/themes/docs/components/quote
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
import * as css from './quote.css';

export interface QuoteProps
  extends
    MarginProps,
    TruncateProps,
    WrapProps,
    SelectableProps,
    SkeletonProps,
    TestIdProps,
    JSX.HTMLAttributes<HTMLQuoteElement> {}

/** Short inline quotation. Renders a `<q>`; the browser supplies surrounding quote marks. */
const Quote: ParentComponent<QuoteProps> = (props) => {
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
    <q class={className()} data-testid={props.testId} {...skeletonProps}>
      {props.children}
    </q>
  );
};

export default Quote;
