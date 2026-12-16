import {
  createSignal,
  type ParentComponent,
  omit,
  useContext,
  merge,
} from 'solid-js';
import type { JSX } from '@solidjs/web';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import {
  TabsListContext,
  TabsContext,
  type TabsListContextValue,
  type TabsTriggerRecord,
} from './context';
import * as shared from './shared.css';

type TabsListSize = 1 | 2;
type TabsListColor = 'accent' | 'neutral';
type TabsListJustify = 'start' | 'center' | 'end';
type TabsListWrap = 'nowrap' | 'wrap' | 'wrap-reverse';

/** `TabsList` props. Visual configuration for the trigger row. */
export interface TabsListProps
  extends RequiredTestIdProps, JSX.HTMLAttributes<HTMLDivElement> {
  /** Visual size on a 1–2 scale. @default 2 */
  size?: TabsListSize;

  /** Indicator and active-text color. @default 'accent' */
  color?: TabsListColor;

  /** Use the strongest color step for the active indicator. @default false */
  highContrast?: boolean;

  /** Trigger alignment along the list axis. @default 'start' */
  justify?: TabsListJustify;

  /** Flex-wrap behavior. @default 'nowrap' */
  wrap?: TabsListWrap;

  /** Wrap focus around the ends of the list with arrow keys. @default true */
  loop?: boolean;
}

/** What `TabsList` fills in unless told otherwise. */
const DEFAULTS = {
  size: 2,
  color: 'accent',
  highContrast: false,
  justify: 'start',
  wrap: 'nowrap',
  loop: true,
} satisfies Partial<TabsListProps>;

/** Container for `TabsTrigger` elements. Renders `<div role="tablist">`. */
export const TabsList: ParentComponent<TabsListProps> = (rawProps) => {
  // Subscribes to context just to enforce the "must be inside <TabsRoot>"
  // invariant; doesn't actually need the value.
  useContext(TabsContext);
  const props = merge(DEFAULTS, rawProps);
  const rest = omit(
    props,
    ...testIdPropKeys,
    'size',
    'color',
    'highContrast',
    'justify',
    'wrap',
    'loop',
    'class',
    'children',
  );

  const contrast = () => (props.highContrast ? 'high' : 'normal');

  const className = () => [
    shared.list,
    shared.size[props.size],
    shared.justify[props.justify],
    shared.wrap[props.wrap],
    shared.color[props.color][contrast()],
    props.class,
  ];

  const triggers = new Map<string, TabsTriggerRecord>();
  const [version, setVersion] = createSignal(0);
  const bump = () => setVersion((current) => current + 1);

  const listCtx: TabsListContextValue = {
    loop: () => props.loop,
    triggers,
    version,
    registerTrigger: (value, record) => {
      triggers.set(value, record);
      bump();
      return () => {
        if (triggers.get(value) === record) {
          triggers.delete(value);
          bump();
        }
      };
    },
  };

  return (
    <TabsListContext value={listCtx}>
      <div
        {...rest}
        role="tablist"
        aria-orientation="horizontal"
        class={className()}
        data-testid={props.testId}
      >
        {props.children}
      </div>
    </TabsListContext>
  );
};
