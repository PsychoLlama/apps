import { createEffect, createRoot, flush, type Setter } from 'solid-js';
import {
  constant,
  seq,
  task,
  withTeardown,
  type Task,
} from '@lib/effects-next';
import { createTestController } from '@lib/effects-next/testing';
import {
  createCell,
  defineCell,
  writableCell,
  type Cell,
  type WritableCell,
} from '../cell';
import { InvalidTargetError } from '../errors';

describe('cell', () => {
  describe('defineCell', () => {
    it('seeds the value from init', async () => {
      const $count = defineCell(() => 1);
      await using effects = createTestController();

      const count = effects.run($count);

      expect(count()).toBe(1);
    });

    it('shares one cell for each seed', async () => {
      const $count = defineCell((count: number) => count);
      const $one = seq([constant(1), $count]);
      const $two = seq([constant(2), $count]);
      await using effects = createTestController();

      const first = effects.run($one);
      const again = effects.run(seq([constant(1), $count]));
      const other = effects.run($two);

      expect(again).toBe(first);
      expect(other).not.toBe(first);
      expect(other()).toBe(2);
    });

    it('starts fresh once released', async () => {
      const init = vi.fn(() => 0);
      const $count = defineCell(init);
      await using effects = createTestController();

      effects.run($count);
      await effects.release($count);
      effects.run($count);

      expect(init).toHaveBeenCalledTimes(2);
    });

    it('hands readers an accessor, not a setter', async () => {
      const $count = defineCell(() => 0);
      await using effects = createTestController();

      const count = effects.run($count);

      expect(count).toBeTypeOf('function');
      expect(count).toHaveLength(0);
    });
  });

  describe('createCell', () => {
    it('reads what its setter wrote, once Solid has flushed', () => {
      const [count, setCount] = createCell(0);

      setCount(1);
      expect(count.read()).toBe(0);

      flush();
      expect(count.read()).toBe(1);
    });

    it('makes a target of the task that returns it', async () => {
      const stop = vi.fn((): void => {});
      const $count = task(() => {
        const [count] = createCell(0);
        return withTeardown(count, stop);
      });
      await using effects = createTestController();

      const [read, write] = writableCell(effects.run($count));
      write(2);
      flush();
      await effects.release($count);

      expect(read()).toBe(2);
      expect(stop).toHaveBeenCalledTimes(1);
    });
  });

  describe('writableCell', () => {
    it('gives the accessor readers have, and the setter behind it', async () => {
      const $count = defineCell(() => 0);
      await using effects = createTestController();
      const count = effects.run($count);

      const [read, write] = writableCell(count);
      write((value) => value + 1);
      flush();

      expect(read).toBe(count);
      expect(count()).toBe(1);
    });

    it('notifies whatever follows the cell', async () => {
      const $count = defineCell(() => 0);
      await using effects = createTestController();
      const count = effects.run($count);
      const [, write] = writableCell(count);

      const seen: number[] = [];
      const dispose = createRoot((dispose) => {
        createEffect(count, (value) => {
          seen.push(value);
        });
        return dispose;
      });
      flush();

      write(1);
      flush();
      dispose();

      expect(seen).toEqual([0, 1]);
    });

    it('refuses an accessor that is not a cell', () => {
      expect(() => writableCell(() => 0)).toThrow(InvalidTargetError);
    });
  });

  describe('types', () => {
    it('defines a sync task that produces a cell', () => {
      expectTypeOf(defineCell(() => 0)).toEqualTypeOf<
        Task<void, Cell<number>, 'sync'>
      >();
    });

    it('takes the seed as the task input', () => {
      expectTypeOf(defineCell((seed: string) => seed.length)).toEqualTypeOf<
        Task<string, Cell<number>, 'sync'>
      >();
    });

    it('hands the creating task the cell and its setter', () => {
      const [count, setCount] = createCell(0);

      expectTypeOf(count).toEqualTypeOf<Cell<number>>();
      expectTypeOf(setCount).toEqualTypeOf<Setter<number>>();
    });

    it('gives a commit the accessor and the setter', () => {
      expectTypeOf(writableCell<number>).returns.toEqualTypeOf<
        WritableCell<number>
      >();
      expectTypeOf<WritableCell<number>>().toEqualTypeOf<
        readonly [read: () => number, write: Setter<number>]
      >();
    });
  });
});
