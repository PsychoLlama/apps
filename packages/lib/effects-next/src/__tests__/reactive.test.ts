import { createRenderEffect, createRoot, createSignal, flush } from 'solid-js';
import { gather, reactive, seq, task, withTeardown } from '../index';
import { unwrap } from '../reactive';
import { createTestController } from '../testing/index';

describe('reactive', () => {
  it('reads the value as it stands each time', () => {
    let count = 1;
    const counter = reactive(() => count);

    expect(counter.read()).toBe(1);
    count = 2;
    expect(counter.read()).toBe(2);
  });

  describe('as a dependency', () => {
    it('gives the next step the value as it stood', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));
      const $doubled = seq([$counter, task((counter: number) => counter * 2)]);

      expect(effects.run($doubled)).toBe(2);

      count = 5;
      expect(effects.run($doubled)).toBe(2);
    });

    it('gives a gather the value as it stood', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));
      const $both = gather([$counter, task(() => 'beside')]);

      expect(effects.run($both)).toEqual([1, 'beside']);

      count = 5;
      expect(effects.run($both)).toEqual([1, 'beside']);
    });

    it('gives a gather that waits the value as it stood', async () => {
      await using effects = createTestController();
      const $counter = task(() => reactive(() => 1));
      const $both = gather([$counter, task(() => Promise.resolve('beside'))]);

      await expect(effects.run($both)).resolves.toEqual([1, 'beside']);
    });

    describe('types', () => {
      it('rejects a next step that takes the wrapper', () => {
        const $counter = task(() => reactive(() => 1));
        const takesWrapper = task((counter: { read: () => number }) => counter);

        // @ts-expect-error The next step is given a number.
        const plan = () => seq([$counter, takesWrapper]);

        expectTypeOf(plan).toBeFunction();
      });
    });
  });

  describe('in a test', () => {
    it('gives the value as it stands each time it is asked', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));

      expect(effects.run($counter)).toBe(1);

      count = 2;
      expect(effects.run($counter)).toBe(2);
    });

    it('gives the value of a plan that waits', async () => {
      await using effects = createTestController();
      const $counter = task(() => Promise.resolve(reactive(() => 1)));

      await expect(effects.run($counter)).resolves.toBe(1);
    });

    it('gives the value through a hold', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));

      await using counter = effects.use($counter);
      count = 3;

      expect(counter()).toBe(3);
    });

    it('does not make a reactive caller follow the value', async () => {
      await using effects = createTestController();
      const [count, setCount] = createSignal(1);
      const $counter = task(() => reactive(count));
      const asked = vi.fn(() => effects.run($counter));

      const dispose = createRoot((disposeRoot) => {
        createRenderEffect(asked, () => {});
        return disposeRoot;
      });
      flush();
      setCount(2);
      flush();

      expect(asked).toHaveBeenCalledTimes(1);

      dispose();
    });

    describe('types', () => {
      it('gives the value inside a reactive one', () => {
        const run = (effects: ReturnType<typeof createTestController>) =>
          effects.run(task(() => reactive(() => 1)));

        expectTypeOf(run).returns.toEqualTypeOf<number>();
      });
    });
  });

  it('is produced once, however often it changes', async () => {
    await using effects = createTestController();
    let count = 1;
    const produce = vi.fn(() => reactive(() => count));
    const $counter = task(produce);

    effects.run($counter);
    count = 2;
    effects.run($counter);

    expect(produce).toHaveBeenCalledTimes(1);
  });

  it('takes a teardown like any other value', async () => {
    const stop = vi.fn((): void => {});
    const $counter = task(() =>
      withTeardown(
        reactive(() => 1),
        stop,
      ),
    );

    {
      await using effects = createTestController();
      expect(effects.run($counter)).toBe(1);
    }

    expect(stop).toHaveBeenCalledTimes(1);
  });

  describe('unwrap', () => {
    it('reads a reactive value', () => {
      expect(unwrap(reactive(() => 'now'))).toBe('now');
    });

    it('leaves any other value as it is', () => {
      const send = () => 'sent';

      expect(unwrap(send)).toBe(send);
      expect(unwrap(null)).toBeNull();
    });

    describe('types', () => {
      it('gives the value inside a reactive one', () => {
        expectTypeOf(unwrap(reactive(() => 1))).toEqualTypeOf<number>();
      });

      it('gives any other value its own type', () => {
        expectTypeOf(unwrap('plain')).toEqualTypeOf<string>();
      });
    });
  });
});
