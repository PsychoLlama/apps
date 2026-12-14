import { createEffect, createRoot, flush, type StoreSetter } from 'solid-js';
import { constant, seq, type Task } from '@lib/effects-next';
import { createTestController } from '@lib/effects-next/testing';
import { InvalidTargetError } from '../errors';
import {
  defineStore,
  writableStore,
  type Store,
  type WritableStore,
} from '../store';

/** What the store under test holds. */
interface State {
  /** How many times something happened. */
  count: number;

  /** Labels, to show that reads are read-only all the way down. */
  tags: string[];
}

describe('store', () => {
  describe('defineStore', () => {
    it('seeds the state from init', async () => {
      const $store = defineStore<State>(() => ({ count: 1, tags: [] }));
      await using effects = createTestController();

      const store = effects.run($store);

      expect(store.count).toBe(1);
    });

    it('shares one store for each seed', async () => {
      const $store = defineStore((count: number) => ({ count }));
      const $one = seq([constant(1), $store]);
      const $two = seq([constant(2), $store]);
      await using effects = createTestController();

      const first = effects.run($one);
      const again = effects.run(seq([constant(1), $store]));
      const other = effects.run($two);

      expect(again).toBe(first);
      expect(other).not.toBe(first);
      expect(other.count).toBe(2);
    });

    it('starts fresh once released', async () => {
      const init = vi.fn(() => ({ count: 0, tags: [] }));
      const $store = defineStore<State>(init);
      await using effects = createTestController();

      effects.run($store);
      await effects.release($store);
      effects.run($store);

      expect(init).toHaveBeenCalledTimes(2);
    });
  });

  describe('writableStore', () => {
    it('gives the store readers have, and the setter behind it', async () => {
      const $store = defineStore<State>(() => ({ count: 0, tags: [] }));
      await using effects = createTestController();
      const store = effects.run($store);

      const [same, write] = writableStore(store);
      write((state) => {
        state.count += 1;
        state.tags.push('new');
      });
      flush();

      expect(same).toBe(store);
      expect(store.count).toBe(1);
      expect(store.tags).toEqual(['new']);
    });

    it('shows a draft the writes made before the flush', async () => {
      const $store = defineStore<State>(() => ({ count: 0, tags: [] }));
      await using effects = createTestController();
      const [store, write] = writableStore(effects.run($store));

      write((state) => {
        state.count = 1;
      });
      let drafted: number | undefined;
      write((state) => {
        drafted = state.count;
      });

      expect(store.count).toBe(0);
      expect(drafted).toBe(1);
    });

    it('notifies whatever follows the store', async () => {
      const $store = defineStore<State>(() => ({ count: 0, tags: [] }));
      await using effects = createTestController();
      const [store, write] = writableStore(effects.run($store));

      const seen: number[] = [];
      const dispose = createRoot((dispose) => {
        createEffect(
          () => store.count,
          (count) => {
            seen.push(count);
          },
        );
        return dispose;
      });
      flush();

      write((state) => {
        state.count = 1;
      });
      flush();
      dispose();

      expect(seen).toEqual([0, 1]);
    });

    it('refuses an object that is not a store', () => {
      const impostor = { count: 0, tags: [] } as unknown as Store<State>;

      expect(() => writableStore(impostor)).toThrow(InvalidTargetError);
    });
  });

  describe('types', () => {
    it('defines a sync task that produces a store', () => {
      expectTypeOf(defineStore<State>).returns.toEqualTypeOf<
        Task<void, Store<State>, 'sync'>
      >();
    });

    it('takes the seed as the task input', () => {
      expectTypeOf(defineStore((count: number) => ({ count }))).toEqualTypeOf<
        Task<number, Store<{ count: number }>, 'sync'>
      >();
    });

    it('is read-only to readers, all the way down', () => {
      const read = (store: Store<State>): void => {
        // @ts-expect-error A store is read-only outside a commit.
        store.count = 1;

        // @ts-expect-error All the way down.
        store.tags[0] = 'nope';
      };

      expectTypeOf(read).toBeFunction();
    });

    it('gives a commit the store and a setter for the writable state', () => {
      expectTypeOf(writableStore<State>).returns.toEqualTypeOf<
        WritableStore<State>
      >();
      expectTypeOf<WritableStore<State>>().toEqualTypeOf<
        readonly [store: Store<State>, write: StoreSetter<State>]
      >();
    });
  });
});
