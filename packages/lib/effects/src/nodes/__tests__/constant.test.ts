import { constant, type Plan } from '../../index';
import { createTestController } from '../../testing';

describe('constant', () => {
  it('produces its value at once', () => {
    const effects = createTestController();

    expect(effects.run(constant(5))).toBe(5);
  });

  describe('types', () => {
    it('is complete and sync', () => {
      const effects = createTestController();
      const $word = constant('word');

      expectTypeOf($word).toExtend<Plan<void, string, 'sync'>>();
      expectTypeOf(effects.run($word)).toEqualTypeOf<string>();
    });
  });
});
