import { createUniqueId, type ParentComponent, omit, merge } from 'solid-js';
import type { JSX } from '@solidjs/web';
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
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import {
  TabsContext,
  type TabsActivationMode,
  type TabsContextValue,
} from './context';

/** `TabsRoot` props. Controlled — `value` and `onValueChange` are required. */
export interface TabsRootProps
  extends
    MarginProps,
    SkeletonProps,
    RequiredTestIdProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** The active tab value. */
  value: string;

  /** Called when the user activates a different tab. */
  onValueChange: (value: string) => void;

  /**
   * `'automatic'` activates the tab on focus; `'manual'` requires Space or
   * Enter. @default 'automatic'
   */
  activationMode?: TabsActivationMode;
}

/** What `TabsRoot` fills in unless told otherwise. */
const DEFAULTS = {
  activationMode: 'automatic',
} satisfies Partial<TabsRootProps>;

/** Container that owns the tabs context. */
export const TabsRoot: ParentComponent<TabsRootProps> = (rawProps) => {
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'value',
    'onValueChange',
    'activationMode',
    'class',
    'children',
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const baseId = createUniqueId();
  const ctx: TabsContextValue = {
    baseId,
    value: () => props.value,
    setValue: (next) => props.onValueChange(next),
    activationMode: () => props.activationMode,

    // `value` is consumer-supplied and may contain whitespace or other
    // characters that aren't valid in space-separated IDREF lists like
    // `aria-controls`. Percent-encode to keep IDs deterministic on both
    // sides (Trigger and Content) without a registration race.
    triggerId: (value) => `${baseId}-trigger-${encodeURIComponent(value)}`,
    contentId: (value) => `${baseId}-content-${encodeURIComponent(value)}`,
  };

  const className = () => [
    resolveMarginClasses(props),
    skeletonClass(),
    props.class,
  ];

  return (
    <TabsContext value={ctx}>
      <div {...skeletonProps} class={className()} data-testid={props.testId}>
        {props.children}
      </div>
    </TabsContext>
  );
};
