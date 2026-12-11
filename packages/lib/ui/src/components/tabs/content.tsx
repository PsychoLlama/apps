import { type JSX, type ParentComponent } from 'solid-js';
import clx from '@lib/classnames';
import { omit } from '@lib/solid-compat';
import { testIdPropKeys, type RequiredTestIdProps } from '../../props/test-id';
import { useTabsContext } from './context';
import * as css from './tabs.css';

/** `TabsContent` props. Always renders a `<div role="tabpanel">`. */
export interface TabsContentProps
  extends RequiredTestIdProps, JSX.HTMLAttributes<HTMLDivElement> {
  /**
   * Identifier matched against `TabsRoot`'s `value`. The panel always
   * mounts but is `hidden` while inactive.
   */
  value: string;
}

/**
 * Tab panel. Always rendered (so trigger `aria-controls` resolves), but
 * `hidden` while inactive. Children only render while active so consumer
 * effects don't run in the background.
 */
export const TabsContent: ParentComponent<TabsContentProps> = (props) => {
  const ctx = useTabsContext();
  const rest = omit(props, ...testIdPropKeys, 'value', 'class', 'children');

  const isActive = () => ctx.value() === props.value;

  const className = () => clx(css.content, props.class);

  return (
    <div
      {...rest}
      role="tabpanel"
      id={ctx.contentId(props.value)}
      aria-labelledby={ctx.triggerId(props.value)}
      tabIndex={0}
      hidden={!isActive()}
      class={className()}
      data-state={isActive() ? 'active' : 'inactive'}
      data-testid={props.testId}
    >
      {isActive() && props.children}
    </div>
  );
};
