/**
 * Menu parts: the items, groups, labels, and separators a menu's
 * `content` is built from. Shared by `DropdownMenu` and `ContextMenu`,
 * which export them under their own prefixes. Deviations are recorded
 * on each menu.
 *
 * @see https://www.radix-ui.com/themes/docs/components/dropdown-menu
 * @see https://www.radix-ui.com/themes/docs/components/context-menu
 */

import { Match, Show, Switch, type JSX } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import IconCheck from 'virtual:icons/mdi/check-bold';
import IconMinus from 'virtual:icons/mdi/minus-thick';
import clx from '@lib/classnames';
import { omit } from '@lib/solid-compat';
import { useFloatingTag, type FloatingElement } from '../floating-ui';
import {
  type RequiredTestIdProps,
  type TestIdProps,
} from '../../../props/test-id';
import {
  MenuRadioContext,
  useMenuContext,
  useMenuRadioContext,
} from './context';
import { NO_SCROLL } from './navigation';
import * as css from './menu.css';

/** Palette a menu highlights its items in. */
export type MenuColor = 'accent' | 'neutral';

/** Semantic palette for a single item, e.g. `'danger'` for a destructive action. */
export type MenuItemColor = MenuColor | 'danger' | 'warning' | 'success';

/** Tri-state value of a checkbox item. */
export type MenuChecked = boolean | 'indeterminate';

/** Native attributes a part passes through, less the ones it owns. */
type PartAttributes = Omit<
  JSX.HTMLAttributes<FloatingElement>,
  'role' | 'children' | 'color' | 'onSelect'
>;

/**
 * The handlers an item owns. Selection is `onSelect`; the rest drive
 * focus and choosing, so they aren't the caller's to replace.
 */
type ItemHandler =
  | 'onClick'
  | 'onclick'
  | 'onKeyDown'
  | 'onkeydown'
  | 'onPointerDown'
  | 'onpointerdown'
  | 'onPointerUp'
  | 'onpointerup'
  | 'onPointerMove'
  | 'onpointermove'
  | 'onPointerLeave'
  | 'onpointerleave';

/** Props every kind of item shares. */
interface ItemOwnProps
  extends RequiredTestIdProps, Omit<PartAttributes, ItemHandler> {
  /** Skips the item for focus and selection. @default false */
  disabled?: boolean;

  /**
   * Text typeahead matches the item by. Defaults to its text content;
   * set it when that's empty or misleading, such as an icon-only item.
   */
  textValue?: string;

  /** Class merged onto the item. */
  class?: string;

  /** The item's label. */
  children: JSX.Element;
}

/** What the shared item needs on top of a part's props. */
interface ItemImplProps extends ItemOwnProps {
  role: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';
  color?: MenuItemColor;
  checkable?: boolean;
  shortcut?: string;
  onSelect?: (event: Event) => void;
  indicator?: JSX.Element;
}

/**
 * The behavior every item shares: focus that follows the mouse,
 * selection by click, Enter, Space, or a press released over it, and
 * the menu closing afterward unless the selection was cancelled.
 */
const ItemImpl = (props: ItemImplProps) => {
  const rest = omit(
    props,
    'role',
    'color',
    'checkable',
    'shortcut',
    'onSelect',
    'indicator',
    'disabled',
    'textValue',
    'class',
    'children',
    'testId',
  );

  const menu = useMenuContext();
  const tag = useFloatingTag();

  // Whether the press began on this item. One that began elsewhere —
  // on the trigger, dragged across — selects on release instead.
  let pressed = false;

  const register = (element: HTMLElement) => {
    menu.textValues.set(element, props);
  };

  const select = () => {
    if (props.disabled) return;

    const event = new Event('select', { cancelable: true });
    props.onSelect?.(event);

    if (event.defaultPrevented) pressed = false;
    else menu.close();
  };

  const isMouse = (event: PointerEvent) => event.pointerType === 'mouse';

  return (
    <Dynamic
      component={tag()}
      {...rest}
      ref={register}
      role={props.role}
      // A disabled item isn't focusable, so a press on it lands on the
      // surface and nothing highlights.
      tabindex={props.disabled ? undefined : -1}
      aria-disabled={props.disabled ? 'true' : undefined}
      class={clx(
        css.item,
        props.checkable && css.checkable,
        props.color && css.itemColor[props.color],
        props.disabled && css.disabled,
        props.class,
      )}
      data-testid={props.testId}
      onClick={select}
      onPointerDown={() => {
        pressed = true;
      }}
      onPointerUp={(event: PointerEvent) => {
        if (!pressed) (event.currentTarget as HTMLElement).click();
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (props.disabled) return;
        if (menu.typingAhead() && event.key === ' ') return;

        if (event.key === 'Enter' || event.key === ' ') {
          (event.currentTarget as HTMLElement).click();

          // Selection only: no page scroll, and no keydown landing on
          // whatever takes focus next.
          event.preventDefault();
        }
      }}
      // Move rather than enter, so focus comes back to the item under a
      // still mouse after the keyboard has moved it elsewhere.
      onPointerMove={(event: PointerEvent) => {
        if (!isMouse(event)) return;

        const item = event.currentTarget as HTMLElement;
        if (props.disabled) menu.surface()?.focus(NO_SCROLL);
        else if (document.activeElement !== item) item.focus(NO_SCROLL);
      }}
      onPointerLeave={(event: PointerEvent) => {
        if (isMouse(event)) menu.surface()?.focus(NO_SCROLL);
      }}
    >
      {props.indicator}
      {props.children}
      <Show when={props.shortcut}>
        <Dynamic component={tag()} class={css.shortcut}>
          {props.shortcut}
        </Dynamic>
      </Show>
    </Dynamic>
  );
};

/** The check gutter, filled while the item is on. */
const Indicator = (props: { checked: MenuChecked }) => {
  const tag = useFloatingTag();

  return (
    <Show when={props.checked !== false}>
      <Dynamic component={tag()} class={css.indicator} aria-hidden="true">
        <Switch>
          <Match when={props.checked === 'indeterminate'}>
            <IconMinus class={css.indicatorIcon} />
          </Match>
          <Match when={props.checked === true}>
            <IconCheck class={css.indicatorIcon} />
          </Match>
        </Switch>
      </Dynamic>
    </Show>
  );
};

/** `MenuItem` props. */
export interface MenuItemProps extends ItemOwnProps {
  /**
   * Fires when the item is chosen. The menu closes afterward unless the
   * handler calls `event.preventDefault()`.
   */
  onSelect?: (event: Event) => void;

  /** Keyboard shortcut shown at the end of the item. Display only. */
  shortcut?: string;

  /** Tints the item's text and highlight. Defaults to the menu's. */
  color?: MenuItemColor;
}

/** An action in a menu. */
export const MenuItem = (props: MenuItemProps) => (
  <ItemImpl {...props} role="menuitem" />
);

/** `MenuCheckboxItem` props. */
export interface MenuCheckboxItemProps extends ItemOwnProps {
  /** Whether the item is on. `'indeterminate'` shows a dash. */
  checked: MenuChecked;

  /**
   * Fires with the next state when the item is chosen: the opposite of
   * `checked`, or `true` from indeterminate. The menu closes afterward
   * unless `onSelect` cancels it.
   */
  onCheckedChange: (checked: boolean) => void;

  /** Fires when the item is chosen, before `onCheckedChange`. */
  onSelect?: (event: Event) => void;

  /** Keyboard shortcut shown at the end of the item. Display only. */
  shortcut?: string;

  /** Tints the item's text and highlight. Defaults to the menu's. */
  color?: MenuItemColor;
}

/** A menu item that toggles a setting on and off. */
export const MenuCheckboxItem = (props: MenuCheckboxItemProps) => {
  const rest = omit(props, 'checked', 'onCheckedChange', 'onSelect');

  return (
    <ItemImpl
      {...rest}
      role="menuitemcheckbox"
      checkable
      aria-checked={
        props.checked === 'indeterminate'
          ? 'mixed'
          : props.checked
            ? 'true'
            : 'false'
      }
      indicator={<Indicator checked={props.checked} />}
      onSelect={(event) => {
        props.onSelect?.(event);
        props.onCheckedChange(
          props.checked === 'indeterminate' ? true : !props.checked,
        );
      }}
    />
  );
};

/** `MenuRadioGroup` props. */
export interface MenuRadioGroupProps extends TestIdProps, PartAttributes {
  /** Value of the chosen item. */
  value: string;

  /** Fires with an item's value when it's chosen. */
  onValueChange: (value: string) => void;

  /** Class merged onto the group. */
  class?: string;

  /** The group's radio items, and anything between them. */
  children: JSX.Element;
}

/** A set of radio items, one of which is chosen. */
export const MenuRadioGroup = (props: MenuRadioGroupProps) => {
  const rest = omit(
    props,
    'value',
    'onValueChange',
    'class',
    'testId',
    'children',
  );
  const tag = useFloatingTag();

  return (
    <MenuRadioContext.Provider
      value={{
        value: () => props.value,
        onValueChange: (value) => props.onValueChange(value),
      }}
    >
      <Dynamic
        component={tag()}
        {...rest}
        role="group"
        class={clx(css.group, props.class)}
        data-testid={props.testId}
      >
        {props.children}
      </Dynamic>
    </MenuRadioContext.Provider>
  );
};

/** `MenuRadioItem` props. */
export interface MenuRadioItemProps extends ItemOwnProps {
  /** The value the group takes when this item is chosen. */
  value: string;

  /** Fires when the item is chosen, before the group's `onValueChange`. */
  onSelect?: (event: Event) => void;

  /** Tints the item's text and highlight. Defaults to the menu's. */
  color?: MenuItemColor;
}

/** One choice in a radio group. */
export const MenuRadioItem = (props: MenuRadioItemProps) => {
  const rest = omit(props, 'value', 'onSelect');
  const group = useMenuRadioContext();
  const checked = () => group.value() === props.value;

  return (
    <ItemImpl
      {...rest}
      role="menuitemradio"
      checkable
      aria-checked={checked() ? 'true' : 'false'}
      indicator={<Indicator checked={checked()} />}
      onSelect={(event) => {
        props.onSelect?.(event);
        group.onValueChange(props.value);
      }}
    />
  );
};

/** `MenuGroup` props. */
export interface MenuGroupProps extends TestIdProps, PartAttributes {
  /** Class merged onto the group. */
  class?: string;

  /** The grouped items. */
  children: JSX.Element;
}

/**
 * A run of related items. Name it with `aria-labelledby` pointing at a
 * menu label, or with `aria-label`.
 */
export const MenuGroup = (props: MenuGroupProps) => {
  const rest = omit(props, 'class', 'testId', 'children');
  const tag = useFloatingTag();

  return (
    <Dynamic
      component={tag()}
      {...rest}
      role="group"
      class={clx(css.group, props.class)}
      data-testid={props.testId}
    >
      {props.children}
    </Dynamic>
  );
};

/** `MenuLabel` props. */
export interface MenuLabelProps extends TestIdProps, PartAttributes {
  /** Class merged onto the label. */
  class?: string;

  /** The label text. */
  children: JSX.Element;
}

/** A heading over a run of items. Not focusable or selectable. */
export const MenuLabel = (props: MenuLabelProps) => {
  const rest = omit(props, 'class', 'testId', 'children');
  const tag = useFloatingTag();

  return (
    <Dynamic
      component={tag()}
      {...rest}
      class={clx(css.label, props.class)}
      data-testid={props.testId}
    >
      {props.children}
    </Dynamic>
  );
};

/** `MenuSeparator` props. */
export interface MenuSeparatorProps
  extends TestIdProps, Omit<PartAttributes, 'aria-orientation'> {
  /** Class merged onto the separator. */
  class?: string;
}

/** A rule between groups of items. */
export const MenuSeparator = (props: MenuSeparatorProps) => {
  const rest = omit(props, 'class', 'testId');
  const tag = useFloatingTag();

  return (
    <Dynamic
      component={tag()}
      {...rest}
      role="separator"
      aria-orientation="horizontal"
      class={clx(css.separator, props.class)}
      data-testid={props.testId}
    />
  );
};
