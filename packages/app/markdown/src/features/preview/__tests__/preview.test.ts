import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { $preview, $previewSession } from '../preview';

/** An `EventSource` driven by the test. jsdom has none. */
class FakeEventSource extends EventTarget {
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static latest: FakeEventSource | undefined;

  readyState = 0;

  constructor() {
    super();
    FakeEventSource.latest = this;
  }

  close() {
    this.readyState = FakeEventSource.CLOSED;
  }

  send(type: string, body: unknown) {
    this.readyState = FakeEventSource.OPEN;
    this.dispatchEvent(new MessageEvent(type, { data: JSON.stringify(body) }));
  }

  fail(readyState: number) {
    this.readyState = readyState;
    this.dispatchEvent(new Event('error'));
  }
}

const DOCUMENT = { name: 'notes.md', text: '# Notes' };

const nextFrame = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });

const open = (effects: ReturnType<typeof createTestController>) => {
  const preview = effects.use($preview);
  effects.use($previewSession);

  const source = FakeEventSource.latest;
  const read = () => {
    flush();
    return preview();
  };

  return { source: source!, read };
};

beforeEach(() => {
  FakeEventSource.latest = undefined;
  vi.stubGlobal('EventSource', FakeEventSource);
  window.location.hash = '#port=8080&token=secret';
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('$previewSession', () => {
  it('shows each version of the document', async () => {
    await using effects = createTestController();
    const { source, read } = open(effects);
    expect(read()).toEqual({ status: 'connecting' });

    source.send('document', DOCUMENT);
    await nextFrame();
    expect(read()).toMatchObject({ status: 'live', document: DOCUMENT });

    const edited = { ...DOCUMENT, text: '# Edited' };
    source.send('document', edited);
    await nextFrame();
    expect(read()).toMatchObject({ status: 'live', document: edited });
  });

  it('skips to the newest of several versions in a frame', async () => {
    await using effects = createTestController();
    const { source, read } = open(effects);

    source.send('document', DOCUMENT);
    source.send('document', { ...DOCUMENT, text: '# Edited' });
    expect(read()).toEqual({ status: 'connecting' });

    await nextFrame();
    expect(read()).toMatchObject({ document: { text: '# Edited' } });
  });

  it('fails without connecting when the address is incomplete', async () => {
    window.location.hash = '';
    await using effects = createTestController();
    const { source, read } = open(effects);

    expect(source).toBeUndefined();
    expect(read()).toEqual({ status: 'failed', failure: 'no-address' });
  });

  it('recovers once an unreachable engine answers', async () => {
    await using effects = createTestController();
    const { source, read } = open(effects);

    source.fail(0);
    await vi.waitFor(() =>
      expect(read()).toEqual({ status: 'failed', failure: 'unreachable' }),
    );

    source.send('document', DOCUMENT);
    await nextFrame();
    expect(read()).toMatchObject({ status: 'live', connected: true });
  });

  it('keeps the document up when the engine drops', async () => {
    await using effects = createTestController();
    const { source, read } = open(effects);
    source.send('document', DOCUMENT);

    source.fail(0);
    await vi.waitFor(() =>
      expect(read()).toEqual({
        status: 'live',
        document: DOCUMENT,
        connected: false,
      }),
    );
  });

  it('tells a refusal and a denied permission apart', async () => {
    const query = vi.fn().mockResolvedValue({ state: 'granted' });
    vi.stubGlobal('navigator', { permissions: { query } });

    await using effects = createTestController();
    const { source, read } = open(effects);
    source.fail(FakeEventSource.CLOSED);
    await vi.waitFor(() =>
      expect(read()).toEqual({ status: 'failed', failure: 'refused' }),
    );

    query.mockResolvedValue({ state: 'denied' });
    source.fail(FakeEventSource.CLOSED);
    await vi.waitFor(() =>
      expect(read()).toEqual({ status: 'failed', failure: 'blocked' }),
    );
  });

  it('disconnects when the engine breaks the protocol', async () => {
    await using effects = createTestController();
    const { source, read } = open(effects);

    source.send('document', { name: 'notes.md' });
    expect(read()).toEqual({ status: 'failed', failure: 'malformed' });
    expect(source.readyState).toBe(FakeEventSource.CLOSED);
  });

  it('closes the tab when the engine is done', async () => {
    const closeTab = vi.spyOn(window, 'close').mockImplementation(() => {});
    await using effects = createTestController();
    const { source, read } = open(effects);
    source.send('document', DOCUMENT);

    source.send('close', {});
    await nextFrame();
    expect(read()).toEqual({ status: 'ended' });
    expect(source.readyState).toBe(FakeEventSource.CLOSED);
    expect(closeTab).toHaveBeenCalledOnce();
  });
});
