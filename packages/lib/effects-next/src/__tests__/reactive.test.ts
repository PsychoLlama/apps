import { createRenderEffect, createRoot, createSignal, flush } from 'solid-js';
import { gather, reactive, seq, task, withTeardown } from '../index';
import { asDependency, unwrap } from '../reactive';
import { createTestController } from '../testing/index';

describe('reactive', () => {
  it('reads the value as it stands each time', () => {
    let count = 1;
    const counter = reactive(() => count);

    expect(counter.read()).toBe(1);
    count = 2;
    expect(counter.read()).toBe(2);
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
      const counter = effects.run($counter);
      expect(counter()).toBe(1);
    }

    expect(stop).toHaveBeenCalledTimes(1);
  });

  describe('as a dependency', () => {
    it('gives the next step the accessor, to read when it wants', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));
      const $describe = seq([
        $counter,
        task((counter: () => number) => () => `count is ${counter()}`),
      ]);

      const describeCount = effects.run($describe);
      count = 5;

      expect(describeCount()).toBe('count is 5');
    });

    it('lets the next step build another reactive value on it', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));
      const $doubled = seq([
        $counter,
        task((counter: () => number) => reactive(() => counter() * 2)),
      ]);

      const doubled = effects.run($doubled);
      count = 5;

      expect(doubled()).toBe(10);
    });

    it('does not run the next step again when the value changes', async () => {
      await using effects = createTestController();
      let count = 1;
      const double = vi.fn((counter: () => number) => counter() * 2);
      const $doubled = seq([task(() => reactive(() => count)), task(double)]);

      expect(effects.run($doubled)).toBe(2);

      count = 5;
      expect(effects.run($doubled)).toBe(2);
      expect(double).toHaveBeenCalledTimes(1);
    });

    it('gives a gather the accessor', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));
      const $both = gather([$counter, task(() => 'beside')]);

      const [counter, beside] = effects.run($both);
      count = 5;

      expect(counter()).toBe(5);
      expect(beside).toBe('beside');
    });

    it('gives a gather that waits the accessor', async () => {
      await using effects = createTestController();
      const $counter = task(() => reactive(() => 1));
      const $both = gather([$counter, task(() => Promise.resolve('beside'))]);

      const [counter] = await effects.run($both);

      expect(counter()).toBe(1);
    });

    describe('types', () => {
      it('rejects a next step that takes the value', () => {
        const $counter = task(() => reactive(() => 1));
        const takesValue = task((counter: number) => counter);

        // @ts-expect-error The next step is given an accessor.
        const plan = () => seq([$counter, takesValue]);

        expectTypeOf(plan).toBeFunction();
      });
    });
  });

  describe('in a test', () => {
    it('gives the accessor', async () => {
      await using effects = createTestController();
      let count = 1;
      const $counter = task(() => reactive(() => count));

      const counter = effects.run($counter);
      count = 2;

      expect(counter()).toBe(2);
    });

    it('gives the accessor of a plan that waits', async () => {
      await using effects = createTestController();
      const $counter = task(() => Promise.resolve(reactive(() => 1)));

      const counter = await effects.run($counter);

      expect(counter()).toBe(1);
    });

    it('gives the accessor through a hold', async () => {
      await using effects = createTestController();
      const $counter = task(() => reactive(() => 3));

      await using held = effects.use($counter);
      const counter = held();

      expect(counter()).toBe(3);
    });

    describe('types', () => {
      it('gives an accessor of the value inside a reactive one', () => {
        const run = (effects: ReturnType<typeof createTestController>) =>
          effects.run(task(() => reactive(() => 1)));

        expectTypeOf(run).returns.toEqualTypeOf<() => number>();
      });
    });
  });

  describe('outside reactivity', () => {
    it('does not make a reactive caller follow what a step read', async () => {
      await using effects = createTestController();
      const [count, setCount] = createSignal(1);
      const $doubled = seq([
        task(() => reactive(count)),
        task((counter: () => number) => counter() * 2),
      ]);
      const asked = vi.fn(() => effects.run($doubled));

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

  describe('asDependency', () => {
    it('gives the accessor of a reactive value, and reads nothing', () => {
      const read = vi.fn(() => 'now');

      expect(asDependency(reactive(read))).toBe(read);
      expect(read).not.toHaveBeenCalled();
    });

    it('leaves any other value as it is', () => {
      expect(asDependency('plain')).toBe('plain');
    });
  });
});
