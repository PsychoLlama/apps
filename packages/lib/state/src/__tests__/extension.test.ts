import { flush, type Setter, type StoreSetter } from 'solid-js';
import { seq, task, type Plan } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { createCell, defineCell } from '../cell';
import { defineCommand } from '../command';
import { defineExtension } from '../extension';
import { defineStore, type Store } from '../store';
import { defineTopic } from '../topic';

/** What the store under test holds. */
interface State {
  /** Everything sent so far, oldest first. */
  messages: string[];
}

describe('extension', () => {
  it('writes cells and stores for each event', async () => {
    const $send = defineTopic<[message: string]>();
    const $store = defineStore<State>(() => ({ messages: [] }));
    const $count = defineCell(() => 0);
    const $extension = defineExtension(
      $send,
      [$store, $count],
      ([, write], [, setCount]) =>
        (message) => {
          write((state) => {
            state.messages.push(message);
          });
          setCount((count) => count + 1);
        },
    );
    await using effects = createTestController();
    effects.run($extension);
    const send = effects.run($send);
    const store = effects.run($store);
    const count = effects.run($count);

    send('hello');
    send('world');
    flush();

    expect(store.messages).toEqual(['hello', 'world']);
    expect(count()).toBe(2);
  });

  it('builds the commit once for each subscription', async () => {
    const $send = defineTopic<[]>();
    const $count = defineCell(() => 0);
    const commit = vi.fn(() => (): void => {});
    await using effects = createTestController();
    effects.run(defineExtension($send, [$count], commit));
    const send = effects.run($send);

    send();
    send();

    expect(commit).toHaveBeenCalledTimes(1);
  });

  it('drops events while it is not held', async () => {
    const $send = defineTopic<[]>();
    const $count = defineCell(() => 0);
    const $extension = defineExtension(
      $send,
      [$count],
      ([, setCount]) =>
        () => {
          setCount((count) => count + 1);
        },
    );
    await using effects = createTestController();
    const send = effects.run($send);
    const count = effects.run($count);

    send();
    {
      await using scope = effects.createScope();
      scope.run($extension);
      send();
    }
    send();
    flush();

    expect(count()).toBe(1);
  });

  it('waits for a target that waits', async () => {
    const $send = defineTopic<[message: string]>();
    const $store = seq([
      task(async () => ['seed']),
      defineStore((messages: string[]) => ({ messages })),
    ]);
    const $extension = defineExtension(
      $send,
      [$store],
      ([, write]) =>
        (message) => {
          write((state) => {
            state.messages.push(message);
          });
        },
    );
    await using effects = createTestController();
    await effects.run($extension);
    const send = effects.run($send);
    const store = await effects.run($store);

    send('hello');
    flush();

    expect(store.messages).toEqual(['seed', 'hello']);
  });

  it('writes a cell made by a task of its own', async () => {
    const $send = defineTopic<[]>();
    const $count = task(() => createCell(0)[0]);
    const $extension = defineExtension(
      $send,
      [$count],
      ([, setCount]) =>
        () => {
          setCount((count) => count + 1);
        },
    );
    await using effects = createTestController();
    effects.run($extension);
    const send = effects.run($send);

    send();
    flush();

    expect(effects.run($count)()).toBe(1);
  });

  describe('types', () => {
    it('hands the commit the topic arguments and the writable targets', () => {
      const $send = defineTopic<[message: string]>();
      const $store = defineStore<State>(() => ({ messages: [] }));
      const $count = defineCell(() => 0);

      const $extension = defineExtension(
        $send,
        [$store, $count],
        (store, count) => {
          expectTypeOf(store).toEqualTypeOf<
            readonly [store: Store<State>, write: StoreSetter<State>]
          >();
          expectTypeOf(count).toEqualTypeOf<
            readonly [read: () => number, write: Setter<number>]
          >();

          return (message) => {
            expectTypeOf(message).toEqualTypeOf<string>();
          };
        },
      );

      expectTypeOf($extension).toEqualTypeOf<Plan<void, void, 'sync'>>();
    });

    it('lets a commit ignore the event arguments', () => {
      const $send = defineTopic<[message: string]>();
      const $count = defineCell(() => 0);

      const $extension = defineExtension(
        $send,
        [$count],
        ([, setCount]) =>
          () => {
            setCount((count) => count + 1);
          },
      );

      expectTypeOf($extension).toEqualTypeOf<Plan<void, void, 'sync'>>();
    });

    it('waits when a target does', () => {
      const $send = defineTopic<[]>();
      const $store = seq([
        task(async () => 'seed'),
        defineStore((message: string) => ({ message })),
      ]);

      expectTypeOf(
        defineExtension($send, [$store], () => () => {}),
      ).toEqualTypeOf<Plan<void, void, 'async'>>();
    });

    it('subscribes to a command like any topic', () => {
      const $store = defineStore<State>(() => ({ messages: [] }));
      const $count = defineCell(() => 0);
      const $send = defineCommand([$store], () => (message: string) => {
        expectTypeOf(message).toEqualTypeOf<string>();
      });

      defineExtension($send, [$count], () => (message) => {
        expectTypeOf(message).toEqualTypeOf<string>();
      });
    });

    it('rejects a target that is not a cell or a store', () => {
      const $send = defineTopic<[]>();
      const $object = task((): State => ({ messages: [] }));
      const $number = task(() => 0);

      const illegal = (): void => {
        // @ts-expect-error A plain object is not a store.
        defineExtension($send, [$object], () => () => {});

        // @ts-expect-error A plain value is not a cell.
        defineExtension($send, [$number], () => () => {});
      };

      expectTypeOf(illegal).toBeFunction();
    });
  });
});
