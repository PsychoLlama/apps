import { For } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { Table } from 'mdast';
import {
  TableBody,
  TableCell,
  TableColumnHeaderCell,
  TableHeader,
  TableRoot,
  TableRow,
} from '@lib/ui';
import { renderInline } from './inline';

const JUSTIFY = { left: 'start', center: 'center', right: 'end' } as const;

/** Render a table. Wide ones scroll within themselves. */
export const renderTable = (node: Table): JSX.Element => {
  const [header, ...rows] = node.children;

  // Rows can be any length. The header decides how many cells each shows.
  const columns = (header?.children ?? []).map((_cell, index) => {
    const align = node.align?.[index];
    return { index, justify: align ? JUSTIFY[align] : undefined };
  });

  return (
    <TableRoot variant="surface">
      <TableHeader>
        <TableRow>
          <For each={columns}>
            {({ index, justify }) => (
              <TableColumnHeaderCell selectable justify={justify}>
                <For each={header?.children[index]?.children}>
                  {renderInline}
                </For>
              </TableColumnHeaderCell>
            )}
          </For>
        </TableRow>
      </TableHeader>
      <TableBody>
        <For each={rows}>
          {(row) => (
            <TableRow>
              <For each={columns}>
                {({ index, justify }) => (
                  <TableCell selectable justify={justify}>
                    <For each={row.children[index]?.children}>
                      {renderInline}
                    </For>
                  </TableCell>
                )}
              </For>
            </TableRow>
          )}
        </For>
      </TableBody>
    </TableRoot>
  );
};
