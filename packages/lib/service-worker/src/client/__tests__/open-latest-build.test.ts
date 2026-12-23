import { stubContainer } from './fake-container';
import { openLatestBuild } from '../open-latest-build';

describe('openLatestBuild', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv('DEV', false);
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const open = () => {
    const reload = vi.fn();
    const started = vi.fn();
    void openLatestBuild(reload).then(started);

    return { reload, started };
  };

  const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);

  /** An update that installs a worker, for the test to finish or fail. */
  const offerUpdate = (container: ReturnType<typeof stubContainer>) => {
    const worker = Object.assign(new EventTarget(), { state: 'installing' });

    container.registration.update.mockImplementation(() => {
      container.registration.installing = worker;

      return Promise.resolve(container.registration);
    });

    return worker;
  };

  it('starts the app when there is no update', async () => {
    stubContainer();
    const { reload, started } = open();
    await tick();
    expect(started).toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('reloads instead of starting the app when a new build is ready', async () => {
    const container = stubContainer();
    offerUpdate(container);
    const { reload, started } = open();
    await tick(1_000);
    expect(reload).not.toHaveBeenCalled();

    container.takeOver();
    await tick(10_000);
    expect(reload).toHaveBeenCalledOnce();
    expect(started).not.toHaveBeenCalled();
  });

  it('waits for a worker that activated before the page heard', async () => {
    const container = stubContainer();
    container.registration.update.mockImplementation(() => {
      container.registration.active = new EventTarget();

      return Promise.resolve(container.registration);
    });
    const { reload, started } = open();
    await tick();
    expect(started).not.toHaveBeenCalled();

    container.takeOver();
    await tick();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('does not check again after its own reload', async () => {
    const container = stubContainer();
    offerUpdate(container);
    open();
    await tick();
    container.takeOver();
    await tick();
    container.registration.update.mockClear();

    const { started } = open();
    await tick();
    expect(started).toHaveBeenCalled();
    expect(container.registration.update).not.toHaveBeenCalled();
  });

  it('starts the app when the check is slow', async () => {
    const container = stubContainer();
    container.registration.update.mockReturnValue(new Promise(() => {}));
    const { reload, started } = open();
    await tick(500);
    expect(started).toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('starts the app when the check fails', async () => {
    const container = stubContainer();
    container.registration.update.mockRejectedValue(new TypeError('Offline.'));
    const { reload, started } = open();
    await tick();
    expect(started).toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('starts the app when the download is slow', async () => {
    const container = stubContainer();
    offerUpdate(container);
    const { reload, started } = open();
    await tick(5_000);
    expect(started).toHaveBeenCalled();

    container.takeOver();
    await tick();
    expect(reload).not.toHaveBeenCalled();
  });

  it('starts the app when the download fails', async () => {
    const container = stubContainer();
    const worker = offerUpdate(container);
    const { reload, started } = open();
    await tick();
    worker.state = 'redundant';
    worker.dispatchEvent(new Event('statechange'));
    await tick();
    expect(started).toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('skips the check for a page that came from the network', async () => {
    const container = stubContainer(null);
    const { started } = open();
    await tick();
    expect(started).toHaveBeenCalled();
    expect(container.registration.update).not.toHaveBeenCalled();
  });

  it('skips the check in Firefox', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0',
    );
    const container = stubContainer();
    const { started } = open();
    await tick();
    expect(started).toHaveBeenCalled();
    expect(container.registration.update).not.toHaveBeenCalled();
  });
});
