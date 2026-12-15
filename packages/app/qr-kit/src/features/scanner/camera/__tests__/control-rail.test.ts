import { flush } from 'solid-js';
import { createTestController } from '@lib/effects-next/testing';
import { $railUpright } from '../control-rail';

// jsdom has no `matchMedia`. Stub one backed by a real `EventTarget`
// whose match tests can flip.
const stubMatchMedia = (matches: boolean) => {
  const media = Object.assign(new EventTarget(), { matches });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media),
  );

  return {
    media,
    turn: (upright: boolean) => {
      media.matches = upright;
      media.dispatchEvent(
        Object.assign(new Event('change'), { matches: upright }),
      );
    },
  };
};

afterEach(() => vi.unstubAllGlobals());

describe('$railUpright', () => {
  it('asks about a phone-sized viewport in landscape', async () => {
    stubMatchMedia(false);
    await using effects = createTestController();

    effects.run($railUpright);

    flush();
    expect(matchMedia).toHaveBeenCalledWith(
      '(orientation: landscape) and (not (min-width: 1024px))',
    );
  });

  it('reads where the rail stands now', async () => {
    stubMatchMedia(true);
    await using effects = createTestController();

    const upright = effects.run($railUpright);

    flush();
    expect(upright()).toBe(true);
  });

  it('follows the device as it turns', async () => {
    const { turn } = stubMatchMedia(false);
    await using effects = createTestController();
    const upright = effects.run($railUpright);

    turn(true);

    flush();
    expect(upright()).toBe(true);
  });

  it('stops listening on release', async () => {
    const { media } = stubMatchMedia(false);
    const removed = vi.spyOn(media, 'removeEventListener');

    {
      await using effects = createTestController();
      effects.run($railUpright);
    }

    flush();
    expect(removed).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
