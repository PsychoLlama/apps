import {
  createComponent,
  For as KeyedFor,
  Index,
  type Accessor,
  type JSX,
} from 'solid-js';

/** Props shared by both ways of keying a list. */
interface ForBaseProps<Items extends readonly unknown[]> {
  /** The list to render. Nothing is rendered for a missing one. */
  each: Items | undefined | null | false;

  /** Rendered in place of the list while it is empty. */
  fallback?: JSX.Element;
}

/** Rows keyed by item: one row follows its item as the list reorders. */
interface KeyedForProps<
  Items extends readonly unknown[],
  Row extends JSX.Element,
> extends ForBaseProps<Items> {
  /** Key rows by item. The default. */
  keyed?: true;

  /** Renders one row from its item and its changing index. */
  children: (item: Items[number], index: Accessor<number>) => Row;
}

/** Rows keyed by position: a row stays put and its item changes. */
interface IndexedForProps<
  Items extends readonly unknown[],
  Row extends JSX.Element,
> extends ForBaseProps<Items> {
  /** Key rows by position, as Solid 1's `<Index>` does. */
  keyed: false;

  /** Renders one row from its changing item and its index. */
  children: (item: Accessor<Items[number]>, index: number) => Row;
}

/**
 * Render a list. Solid 2's `<For>`, which takes over from `<Index>`
 * through `keyed={false}`.
 *
 * ```tsx
 * <For each={values()} keyed={false}>
 *   {(value, index) => <Thumb value={value()} index={index} />}
 * </For>
 * ```
 *
 * Solid 2 also keys by a function (`keyed={(item) => item.id}`). Solid 1
 * has nothing to stand in for that, so it is left out.
 */
export function For<Items extends readonly unknown[], Row extends JSX.Element>(
  props: KeyedForProps<Items, Row>,
): JSX.Element;
export function For<Items extends readonly unknown[], Row extends JSX.Element>(
  props: IndexedForProps<Items, Row>,
): JSX.Element;
export function For<Items extends readonly unknown[], Row extends JSX.Element>(
  props: KeyedForProps<Items, Row> | IndexedForProps<Items, Row>,
): JSX.Element {
  // Read once: which component renders the list can't change under it.
  // eslint-disable-next-line solid/reactivity -- See above.
  return props.keyed === false
    ? createComponent(Index<Items, Row>, props)
    : createComponent(KeyedFor<Items, Row>, props);
}
