/**
 * Callout component.
 *
 * Ported from Radix UI Themes Callout. Simplified to a single component
 * with an optional `icon` prop instead of compound Root/Icon/Text.
 *
 * @see https://www.radix-ui.com/themes/docs/components/callout
 */

import { type ParentComponent, omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
import IconInformation from 'virtual:icons/mdi/information-outline';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import { type SkeletonProps, skeletonPropKeys } from '../../props/skeleton';
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
import Flex from '../flex/flex';
import * as css from './callout.css';

const rootGap = { 1: 2, 2: 3, 3: 4 } as const;
const contentGap = { 1: 2, 2: 2, 3: 3 } as const;

type Size = 1 | 2 | 3;
type Variant = 'soft' | 'surface' | 'outline';
type Color = 'accent' | 'neutral' | 'danger' | 'warning' | 'success';

export interface CalloutProps
  extends
    MarginProps,
    SkeletonProps,
    TestIdProps,
    JSX.HTMLAttributes<HTMLDivElement> {
  /** Visual size on a 1–3 scale. @default 2 */
  size?: Size;

  /** Visual treatment. @default 'soft' */
  variant?: Variant;

  /** Semantic color. @default 'accent' */
  color?: Color;

  /** Use high-contrast text for stronger emphasis. @default false */
  highContrast?: boolean;

  /** Icon element displayed before the text. @default info icon */
  icon?: JSX.Element;
}

/** What `Callout` fills in unless told otherwise. */
const DEFAULTS = {
  size: 2,
  variant: 'soft',
  color: 'accent',
  highContrast: false,
} satisfies Partial<CalloutProps>;

/** Informational container with an optional icon. Multiple children stack vertically alongside the icon. */
const Callout: ParentComponent<CalloutProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    ...skeletonPropKeys,
    'size',
    'variant',
    'color',
    'highContrast',
    'icon',
    'class',
    'children',
  );

  const contrast = () => (props.highContrast ? 'high' : 'normal');

  const className = () => [
    resolveMarginClasses(props),
    css.size[props.size],
    css.variantColor[props.variant][props.color][contrast()],
    props.class,
  ];

  return (
    <Flex
      as="div"
      align="start"
      gap={rootGap[props.size]}
      class={className()}
      role="note"
      testId={props.testId}
      skeleton={props.skeleton}
      {...rest}
    >
      <Flex as="div" align="center" class={css.iconSize[props.size]}>
        {props.icon ?? <IconInformation />}
      </Flex>
      <Flex
        as="div"
        direction="column"
        gap={contentGap[props.size]}
        class={css.content}
      >
        {props.children}
      </Flex>
    </Flex>
  );
};

export default Callout;
