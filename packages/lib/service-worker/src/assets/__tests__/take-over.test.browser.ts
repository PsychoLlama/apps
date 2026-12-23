import { deleteLegacyCache } from '../legacy';
import { takeOver } from '../take-over';

describe('takeOver', () => {
  const setup = () => {
    const skipWaiting = vi.fn(() => Promise.resolve());
    vi.stubGlobal('skipWaiting', skipWaiting);

    return { skipWaiting };
  };

  afterEach(async () => {
    vi.unstubAllGlobals();
    await deleteLegacyCache();
  });

  it('activates without waiting', async () => {
    const { skipWaiting } = setup();
    await takeOver();
    expect(skipWaiting).toHaveBeenCalledOnce();
  });

  it('waits for tabs that rely on the legacy cache', async () => {
    const { skipWaiting } = setup();
    await caches.open('assets:1');
    await takeOver();
    expect(skipWaiting).not.toHaveBeenCalled();
  });
});
