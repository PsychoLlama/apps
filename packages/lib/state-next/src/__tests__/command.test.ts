import { flush } from 'solid-js';
import { seq, task } from '@lib/effects-next';
import { createTestController } from '@lib/effects-next/testing';
import { defineCell } from '../cell';
import { defineCommand } from '../command';
import { defineExtension } from '../extension';
import { defineStore } from '../store';
import type { Topic } from '../topic';

/** What the store under test holds. */
interface State {
  /** Everything sent so far, oldest first. */
  messages: string[];
}

describe('command', () => {
  it('commits each event to its targets', async () => {
    const $store = defineStore<State>(() => ({ messages: [] }));
    const $send = defineCommand([$store], ([, write]) => (message: string) => {
      write((state) => {
        state.messages.push(message);
      });
    });
    await using effects = createTestController();
    const send = effects.run($send);
    const store = effects.run($store);

    send('hello');
    flush();

    expect(store.messages).toEqual(['hello']);
  });

  it('shares one publisher within a controller', async () => {
    const $count = defineCell(() => 0);
    const $increment = defineCommand([$count], ([, setCount]) => () => {
      setCount((count) => count + 1);
    });
    await using effects = createTestController();

    const first = effects.run($increment);
    const again = effects.run($increment);
    first();
    flush();

    expect(again).toBe(first);
    expect(effects.run($count)()).toBe(1);
  });

  it('commits before the extensions subscribed to it', async () => {
    const $store = defineStore<State>(() => ({ messages: [] }));
    const $seen = defineCell((): readonly string[] => []);
    const $send = defineCommand([$store], ([, write]) => (message: string) => {
      write((state) => {
        state.messages.push(message);
      });
    });
    const $echo = defineExtension(
      $send,
      [$store, $seen],
      ([, write], [, setSeen]) =>
        () => {
          // The draft is where an earlier write in the same event shows.
          write((state) => {
            setSeen([...state.messages]);
          });
        },
    );
    await using effects = createTestController();
    effects.run($echo);
    const send = effects.run($send);
    const seen = effects.run($seen);

    send('hello');
    flush();

    expect(seen()).toEqual(['hello']);
  });

  it('builds the commit once, however many events it handles', async () => {
    const $count = defineCell(() => 0);
    const commit = vi.fn(() => (): void => {});
    await using effects = createTestController();
    const send = effects.run(defineCommand([$count], commit));

    send();
    send();

    expect(commit).toHaveBeenCalledTimes(1);
  });

  describe('types', () => {
    it('takes its arguments from the commit', () => {
      const $store = defineStore<State>(() => ({ messages: [] }));
      const $send = defineCommand(
        [$store],
        ([, write]) =>
          (message: string) => {
            write((state) => {
              state.messages.push(message);
            });
          },
      );

      expectTypeOf($send).toEqualTypeOf<Topic<[message: string], 'sync'>>();
    });

    it('waits when a target does', () => {
      const $store = seq([
        task(async () => ['seed']),
        defineStore((messages: string[]) => ({ messages })),
      ]);

      expectTypeOf(defineCommand([$store], () => () => {})).toEqualTypeOf<
        Topic<[], 'async'>
      >();
    });
  });
});
