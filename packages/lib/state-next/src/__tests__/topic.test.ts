import { createMemo, createRoot, createSignal, flush } from 'solid-js';
import { constant, gather, seq, task, type Task } from '@lib/effects-next';
import { createTestController } from '@lib/effects-next/testing';
import { InvalidTopicError } from '../errors';
import {
  defineTopic,
  subscribe,
  type Publish,
  type Topic,
  type TopicValues,
} from '../topic';

/** A subscription that produces nothing. */
const none = (): void => {};

describe('topic', () => {
  describe('defineTopic', () => {
    it('delivers an event to every subscriber', async () => {
      const $send = defineTopic<[count: number, label: string]>();
      const first = vi.fn<(count: number, label: string) => void>();
      const second = vi.fn<(count: number, label: string) => void>();
      await using effects = createTestController();
      const send = effects.run($send);
      effects.run(seq([gather([$send]), task(subscribe(() => first, none))]));
      effects.run(seq([gather([$send]), task(subscribe(() => second, none))]));

      send(1, 'one');

      expect(first).toHaveBeenCalledWith(1, 'one');
      expect(second).toHaveBeenCalledWith(1, 'one');
    });

    it('hands a subscriber whatever else was gathered', async () => {
      const $send = defineTopic<[count: number]>();
      const seen = vi.fn<(count: number, label: string) => void>();
      await using effects = createTestController();
      const send = effects.run($send);
      effects.run(
        seq([
          gather([$send, constant('label')]),
          task(
            subscribe(
              (label: string) => (count: number) => {
                seen(count, label);
              },
              none,
            ),
          ),
        ]),
      );

      send(1);

      expect(seen).toHaveBeenCalledWith(1, 'label');
    });

    it('produces what the subscription selects', async () => {
      const $send = defineTopic<[]>();
      await using effects = createTestController();
      const send = effects.run($send);

      const selected = effects.run(
        seq([
          gather([$send]),
          task(
            subscribe(
              () => () => {},
              (publish: Publish<[]>) => publish,
            ),
          ),
        ]),
      );

      expect(selected).toBe(send);
    });

    it('stops delivering to a subscriber once it is released', async () => {
      const $send = defineTopic<[]>();
      const seen = vi.fn<() => void>();
      const $subscribed = seq([
        gather([$send]),
        task(subscribe(() => seen, none)),
      ]);
      await using effects = createTestController();
      const send = effects.run($send);

      effects.run($subscribed);
      await effects.release($subscribed);
      send();

      expect(seen).not.toHaveBeenCalled();
    });

    it('closes the channel once the topic is released', async () => {
      const $send = defineTopic<[]>();
      await using effects = createTestController();
      const send = effects.run($send);

      await effects.release($send);

      expect(() => subscribe(() => () => {}, none)([send])).toThrow(
        InvalidTopicError,
      );
    });

    it('refuses a function that is not a publisher', () => {
      const impostor = (() => {}) as unknown as Publish<[]>;

      expect(() => subscribe(() => () => {}, none)([impostor])).toThrow(
        InvalidTopicError,
      );
    });

    it('shares one publisher within a controller', async () => {
      const $send = defineTopic<[]>();
      await using effects = createTestController();
      await using other = createTestController();

      const send = effects.run($send);
      const again = effects.run($send);
      const elsewhere = other.run($send);

      expect(again).toBe(send);
      expect(elsewhere).not.toBe(send);
    });

    it('keeps separate topics apart', async () => {
      const $first = defineTopic<[]>();
      const $second = defineTopic<[]>();
      const seen = vi.fn<() => void>();
      await using effects = createTestController();
      const second = effects.run($second);
      effects.run(seq([gather([$first]), task(subscribe(() => seen, none))]));

      second();

      expect(seen).not.toHaveBeenCalled();
    });

    it('applies what every subscriber wrote in one flush', async () => {
      const $send = defineTopic<[count: number]>();
      const [first, setFirst] = createSignal(0);
      const [second, setSecond] = createSignal(0);
      await using effects = createTestController();
      const send = effects.run($send);
      effects.run(
        seq([
          gather([$send]),
          task(subscribe(() => (count: number) => void setFirst(count), none)),
        ]),
      );
      effects.run(
        seq([
          gather([$send]),
          task(subscribe(() => (count: number) => void setSecond(count), none)),
        ]),
      );

      // A test reads signals where it stands. Nothing follows them.
      /* eslint-disable solid/reactivity */
      send(1);
      const before = [first(), second()];
      flush();

      expect(before).toEqual([0, 0]);
      expect([first(), second()]).toEqual([1, 1]);

      /* eslint-enable solid/reactivity */
    });

    it("keeps what a subscriber reads out of the publisher's scope", async () => {
      const $send = defineTopic<[]>();
      const [count, setCount] = createSignal(0);
      await using effects = createTestController();
      const send = effects.run($send);
      effects.run(
        seq([gather([$send]), task(subscribe(() => () => void count(), none))]),
      );

      let runs = 0;
      const dispose = createRoot((dispose) => {
        const sent = createMemo(() => {
          runs += 1;
          send();
          return runs;
        });

        // Read once, to make the memo compute.
        // eslint-disable-next-line solid/reactivity
        sent();
        return dispose;
      });

      setCount(1);
      flush();
      dispose();

      expect(runs).toBe(1);
    });
  });

  describe('types', () => {
    it('defines a sync task that produces a publisher', () => {
      const $send = defineTopic<[done: boolean, label: string]>();

      expectTypeOf($send).toEqualTypeOf<
        Task<void, Publish<[done: boolean, label: string]>, 'sync'>
      >();
      expectTypeOf($send).toExtend<
        Topic<[done: boolean, label: string], 'sync'>
      >();
    });

    it('recovers the arguments a topic carries', () => {
      type Send = Topic<[done: boolean, label: string], 'sync'>;

      expectTypeOf<TopicValues<Send>>().toEqualTypeOf<
        [done: boolean, label: string]
      >();
    });

    it('rejects the wrong arguments', () => {
      const illegal = (send: Publish<[done: boolean]>): void => {
        // @ts-expect-error A string is not the boolean the topic carries.
        send('yes');
      };

      expectTypeOf(illegal).toBeFunction();
    });
  });
});
