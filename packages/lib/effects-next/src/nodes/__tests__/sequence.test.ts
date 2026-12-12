import { constant, seq, task, type Plan } from '../../index';
import { createTestController } from '../../testing';

describe('sequence', () => {
  it('gives each step the value of the one before', () => {
    const effects = createTestController();
    const $double = task((input: number) => input * 2);
    const $label = task((input: number) => `total: ${input}`);
    const $total = seq([constant(5), $double, $label]);

    expect(effects.run($total)).toBe('total: 10');
  });

  it('produces each step before the next begins', async () => {
    const effects = createTestController();
    const order: string[] = [];
    const $socket = task(async () => void order.push('socket'));
    const $channel = task(() => void order.push('channel'));
    const $room = task(() => void order.push('room'));

    await effects.run(seq([$socket, $channel, $room]));

    expect(order).toEqual(['socket', 'channel', 'room']);
  });

  it('nests', () => {
    const effects = createTestController();
    const $double = task((input: number) => input * 2);
    const $quadruple = seq([$double, $double]);

    expect(effects.run(seq([constant(5), $quadruple]))).toBe(20);
  });

  describe('identity', () => {
    it('reaches one node from the same task and input', () => {
      const effects = createTestController();
      const load = vi.fn((id: string) => ({ id }));
      const $user = task(load);

      const first = effects.run(seq([constant('a'), $user]));
      const second = effects.run(seq([constant('a'), $user]));

      expect(second).toBe(first);
      expect(load).toHaveBeenCalledTimes(1);
    });

    it('makes two nodes of one task and two inputs', () => {
      const effects = createTestController();
      const load = vi.fn((id: string) => ({ id }));
      const $user = task(load);

      const first = effects.run(seq([constant('a'), $user]));
      const second = effects.run(seq([constant('b'), $user]));

      expect(first).toEqual({ id: 'a' });
      expect(second).toEqual({ id: 'b' });
      expect(load).toHaveBeenCalledTimes(2);
    });

    it('compares inputs by identity', () => {
      const effects = createTestController();
      const load = vi.fn((options: { id: string }) => options.id);
      const $user = task(load);

      effects.run(seq([constant({ id: 'a' }), $user]));
      effects.run(seq([constant({ id: 'a' }), $user]));

      expect(load).toHaveBeenCalledTimes(2);
    });

    it('reaches one node whichever path produced its input', async () => {
      const effects = createTestController();
      const socket = {};
      const subscribe = vi.fn((it: object) => ({ socket: it }));
      const $subscribe = task(subscribe);
      const $socket = task(() => socket);
      const $socketLater = task(async () => socket);

      const first = effects.run(seq([$socket, $subscribe]));
      const second = await effects.run(seq([$socketLater, $subscribe]));

      expect(second).toBe(first);
      expect(subscribe).toHaveBeenCalledTimes(1);
    });

    it('shares a step with every sequence that passes through it', async () => {
      const effects = createTestController();
      const connect = vi.fn(async () => ({}));
      const $socket = task(connect);
      const $chat = seq([$socket, task((socket: object) => socket)]);
      const $presence = seq([$socket, task((socket: object) => socket)]);

      const chat = effects.run($chat);
      const presence = effects.run($presence);

      expect(await presence).toBe(await chat);
      expect(connect).toHaveBeenCalledTimes(1);
    });
  });

  describe('immediacy', () => {
    it('runs steps that are ready without waiting', () => {
      const effects = createTestController();
      const order: string[] = [];
      const $first = task(() => void order.push('first'));
      const $second = task(() => void order.push('second'));
      const $later = task(async () => void order.push('later'));
      const $after = task(() => void order.push('after'));

      void effects.run(seq([$first, $second, $later, $after]));

      expect(order).toEqual(['first', 'second', 'later']);
    });

    it('still returns a promise once a step that took time is in', async () => {
      const effects = createTestController();
      const $five = task(async () => 5);
      const $double = task((input: number) => input * 2);
      await effects.run($five);

      const ten = effects.run(seq([$five, $double]));

      expect(ten).toBeInstanceOf(Promise);
      await expect(ten).resolves.toBe(10);
    });
  });

  describe('types', () => {
    it('takes the first input and produces the last value', () => {
      const $length = task((word: string) => word.length);
      const $double = task((input: number) => input * 2);
      const $twice = seq([$length, $double]);

      expectTypeOf($twice).toExtend<Plan<string, number>>();
      expectTypeOf($twice).not.toExtend<Plan<void, number>>();
    });

    it('is complete when its first step is', () => {
      const $double = task((input: number) => input * 2);
      const $ten = seq([constant(5), $double]);

      expectTypeOf($ten).toExtend<Plan<void, number>>();
    });

    it('rejects a step that cannot take the value before it', () => {
      const $length = task((word: string) => word.length);

      // @ts-expect-error A number is not a word.
      seq([constant(5), $length]);
    });

    it('is sync when every step is', () => {
      const effects = createTestController();
      const $double = task((input: number) => input * 2);
      const $ten = seq([constant(5), $double]);

      expectTypeOf($ten).toExtend<Plan<void, number, 'sync'>>();
      expectTypeOf(effects.run($ten)).toEqualTypeOf<number>();
    });

    it('is async when any step is', () => {
      const effects = createTestController();
      const $double = task(async (input: number) => input * 2);
      const $label = task((input: number) => `${input}`);
      const $ten = seq([constant(5), $double, $label]);

      expectTypeOf($ten).toExtend<Plan<void, string, 'async'>>();
      expectTypeOf($ten).not.toExtend<Plan<void, string, 'sync'>>();
      expectTypeOf(effects.run($ten)).toEqualTypeOf<Promise<string>>();
    });
  });
});
