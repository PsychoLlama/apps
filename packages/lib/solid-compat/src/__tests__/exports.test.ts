import * as compat from '@lib/solid-compat';

/**
 * Runs once on each version of Solid, against whichever half the
 * `solid2` export condition selects. Both have to match the one list.
 */
describe('@lib/solid-compat', () => {
  it('exports the same names on both versions of Solid', () => {
    expect(Object.keys(compat).sort()).toEqual([
      'Errored',
      'For',
      'NoHydration',
      'batch',
      'createContext',
      'createEffect',
      'defaults',
      'dynamic',
      'isServer',
      'isStatic',
      'merge',
      'omit',
      'onSettled',
    ]);
  });
});
