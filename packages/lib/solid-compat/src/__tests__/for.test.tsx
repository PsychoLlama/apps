import { render } from '@solidjs/testing-library';
import { createSignal, type Accessor } from 'solid-js';
import { For } from '@lib/solid-compat';

describe('For', () => {
  it('keys rows by item by default', async () => {
    const [list, setList] = createSignal(['a', 'b']);
    const rows: Array<{ item: string; index: Accessor<number> }> = [];
    render(() => (
      <For each={list()}>
        {(item, index) => {
          rows.push({ item, index });
          return null;
        }}
      </For>
    ));

    expect(rows.map((row) => row.item)).toEqual(['a', 'b']);
    expect(rows.map((row) => row.index())).toEqual([0, 1]);

    // A new item is a new row. The rows that stayed are not rebuilt.
    setList(['a', 'c']);
    await vi.waitFor(() => {
      expect(rows.map((row) => row.item)).toEqual(['a', 'b', 'c']);
    });
  });

  it('keys rows by position when `keyed` is false', async () => {
    const [list, setList] = createSignal(['a', 'b']);
    const rows: Array<{ item: Accessor<string>; index: number }> = [];
    render(() => (
      <For each={list()} keyed={false}>
        {(item, index) => {
          rows.push({ item, index });
          return null;
        }}
      </For>
    ));

    expect(rows.map((row) => row.item())).toEqual(['a', 'b']);
    expect(rows.map((row) => row.index)).toEqual([0, 1]);

    // A new item lands in the row already at its position.
    setList(['a', 'c']);
    await vi.waitFor(() => {
      expect(rows.map((row) => row.item())).toEqual(['a', 'c']);
    });
    expect(rows).toHaveLength(2);
  });

  it('adds a row for each position the list grows by', async () => {
    const [list, setList] = createSignal(['a']);
    const rows: Array<Accessor<string>> = [];
    render(() => (
      <For each={list()} keyed={false}>
        {(item) => {
          rows.push(item);
          return null;
        }}
      </For>
    ));

    setList(['a', 'b']);
    await vi.waitFor(() => {
      expect(rows.map((item) => item())).toEqual(['a', 'b']);
    });
  });
});
