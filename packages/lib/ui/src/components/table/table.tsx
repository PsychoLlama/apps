/**
 * Table component.
 *
 * Ported from Radix UI Themes Table. Renders an HTML `<table>` composed
 * from seven flat exports — `TableRoot`, `TableHeader`, `TableBody`,
 * `TableRow`, `TableCell`, `TableColumnHeaderCell`, `TableRowHeaderCell`.
 *
 * Deviations from Radix:
 * - `size`, `variant`, `layout`, row `align`, and cell `justify` are
 *   static props — no responsive object form.
 * - Subcomponents are tag-locked (no `as` / `asChild`); each owns its
 *   semantic element (`<table>`, `<thead>`, `<tbody>`, `<tr>`,
 *   `<td>`, `<th>`).
 * - Drops the per-cell `width` and `padding` props. Use `class` or
 *   `style` if a cell needs to override the size's defaults; the
 *   var-driven cell system would otherwise compete with the user's
 *   class on equal specificity.
 * - Cells require an explicit `selectable` boolean. Tabular data
 *   varies cell-by-cell whether the content is meant to be copied
 *   (emails, IDs) or chrome (counts, status labels), so the type
 *   system forces the call site to declare intent. Static content
 *   still gets the prompt — selectability is a meaning question, not
 *   a "is the value dynamic" question.
 * - No `highContrast` styling. Recorded as a deferred deviation.
 *
 * @see https://www.radix-ui.com/themes/docs/components/table
 */

import { type ParentComponent, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { defaults } from '../_internal/defaults';
import clx from '@lib/classnames';
import {
  marginPropKeys,
  resolveMarginClasses,
  type MarginProps,
} from '../../props/margin';
import {
  resolveSelectableClass,
  type RequiredSelectableProps,
} from '../../props/selectable';
import {
  type SkeletonProps,
  skeletonPropKeys,
  useSkeleton,
} from '../../props/skeleton';
import { testIdPropKeys, type TestIdProps } from '../../props/test-id';
import ScrollArea from '../scroll-area/scroll-area';
import * as css from './table.css';

/** Visual size step. Controls cell padding, min-height, and font size. */
export type TableSize = 1 | 2 | 3;

/** Visual treatment of the wrapper. */
export type TableVariant = 'surface' | 'ghost';

/** `table-layout` mode. */
export type TableLayout = 'auto' | 'fixed';

/** Cross-axis vertical alignment of cells in a row. */
export type TableRowAlign = 'start' | 'center' | 'end' | 'baseline';

/** Horizontal alignment of cell contents. */
export type TableCellJustify = 'start' | 'center' | 'end';

export interface TableRootProps
  extends
    MarginProps,
    SkeletonProps,
    TestIdProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Visual size. @default 2 */
  size?: TableSize;

  /** Visual treatment. @default 'ghost' */
  variant?: TableVariant;

  /** Table layout algorithm. */
  layout?: TableLayout;

  /** Table content (`<thead>` / `<tbody>` sections). */
  children?: JSX.Element;
}

/** Scroll wrapper around a `<table>`. Owns size and variant. */
export const TableRoot: ParentComponent<TableRootProps> = (rawProps) => {
  const props = defaults(rawProps, { size: 2, variant: 'ghost' });
  const rest = omit(
    props,
    ...marginPropKeys,
    ...testIdPropKeys,
    'size',
    'variant',
    'layout',
    'class',
    'children',
    ...skeletonPropKeys,
  );
  const [skeletonClass, skeletonProps] = useSkeleton(props, rest);

  const className = () =>
    clx(
      resolveMarginClasses(props),
      css.root,
      css.size[props.size],
      css.variant[props.variant],
      skeletonClass(),
      props.class,
    );

  const tableClassName = () =>
    clx(css.table, props.layout && css.layout[props.layout]);

  return (
    <div class={className()} data-testid={props.testId} {...skeletonProps}>
      <ScrollArea>
        <table class={tableClassName()}>{props.children}</table>
      </ScrollArea>
    </div>
  );
};

export interface TableHeaderProps
  extends TestIdProps, JSX.HTMLAttributes<HTMLTableSectionElement> {}

/** `<thead>` section. Holds column header rows. */
export const TableHeader: ParentComponent<TableHeaderProps> = (props) => {
  const rest = omit(props, ...testIdPropKeys, 'class', 'children');

  const className = () => clx(css.header, props.class);

  return (
    <thead {...rest} class={className()} data-testid={props.testId}>
      {props.children}
    </thead>
  );
};

export interface TableBodyProps
  extends TestIdProps, JSX.HTMLAttributes<HTMLTableSectionElement> {}

/** `<tbody>` section. Holds data rows. */
export const TableBody: ParentComponent<TableBodyProps> = (props) => {
  const rest = omit(props, ...testIdPropKeys, 'class', 'children');

  const className = () => clx(css.body, props.class);

  return (
    <tbody {...rest} class={className()} data-testid={props.testId}>
      {props.children}
    </tbody>
  );
};

export interface TableRowProps
  extends TestIdProps, JSX.HTMLAttributes<HTMLTableRowElement> {
  /** Vertical alignment of cells in this row. Inherits from the section. */
  align?: TableRowAlign;
}

/** `<tr>` row. Optionally aligns its cells along the cross axis. */
export const TableRow: ParentComponent<TableRowProps> = (props) => {
  const rest = omit(props, ...testIdPropKeys, 'align', 'class', 'children');

  const className = () =>
    clx(css.row, props.align && css.align[props.align], props.class);

  return (
    <tr {...rest} class={className()} data-testid={props.testId}>
      {props.children}
    </tr>
  );
};

export interface TableCellProps
  extends
    RequiredSelectableProps,
    TestIdProps,
    Omit<JSX.TdHTMLAttributes<HTMLTableCellElement>, 'width'> {
  /** Horizontal alignment of the cell's contents. */
  justify?: TableCellJustify;
}

/** `<td>` data cell. */
export const TableCell: ParentComponent<TableCellProps> = (props) => {
  const rest = omit(
    props,
    ...testIdPropKeys,
    'justify',
    'selectable',
    'class',
    'children',
  );

  const className = () =>
    clx(
      css.cell,
      props.justify && css.justify[props.justify],
      resolveSelectableClass(props),
      props.class,
    );

  return (
    <td {...rest} class={className()} data-testid={props.testId}>
      {props.children}
    </td>
  );
};

export interface TableColumnHeaderCellProps
  extends
    RequiredSelectableProps,
    TestIdProps,
    Omit<JSX.ThHTMLAttributes<HTMLTableCellElement>, 'width' | 'scope'> {
  /** Horizontal alignment of the cell's contents. */
  justify?: TableCellJustify;
}

/** `<th scope="col">` cell. Labels a column. */
export const TableColumnHeaderCell: ParentComponent<
  TableColumnHeaderCellProps
> = (props) => {
  const rest = omit(
    props,
    ...testIdPropKeys,
    'justify',
    'selectable',
    'class',
    'children',
  );

  const className = () =>
    clx(
      css.cell,
      css.columnHeaderCell,
      props.justify && css.justify[props.justify],
      resolveSelectableClass(props),
      props.class,
    );

  return (
    <th {...rest} class={className()} data-testid={props.testId} scope="col">
      {props.children}
    </th>
  );
};

export interface TableRowHeaderCellProps
  extends
    RequiredSelectableProps,
    TestIdProps,
    Omit<JSX.ThHTMLAttributes<HTMLTableCellElement>, 'width' | 'scope'> {
  /** Horizontal alignment of the cell's contents. */
  justify?: TableCellJustify;
}

/** `<th scope="row">` cell. Labels a row. */
export const TableRowHeaderCell: ParentComponent<TableRowHeaderCellProps> = (
  props,
) => {
  const rest = omit(
    props,
    ...testIdPropKeys,
    'justify',
    'selectable',
    'class',
    'children',
  );

  const className = () =>
    clx(
      css.cell,
      css.rowHeaderCell,
      props.justify && css.justify[props.justify],
      resolveSelectableClass(props),
      props.class,
    );

  return (
    <th {...rest} class={className()} data-testid={props.testId} scope="row">
      {props.children}
    </th>
  );
};
