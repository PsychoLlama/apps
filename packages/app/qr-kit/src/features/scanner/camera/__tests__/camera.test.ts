import { flush } from 'solid-js';
import { reactive, task } from '@lib/effects';
import { createTestController } from '@lib/effects/testing';
import { $autoStart } from '../../../preferences/auto-start';
import {
  $autoStartScan,
  $camera,
  $cameraFailed,
  $cameraOpened,
  $liveCamera,
  $scanRequested,
  $scanStopped,
  $setZoom,
  $toggleTorch,
  $torchToggled,
  $zoomChanged,
  wantsCamera,
} from '../camera';
import {
  cameraPermissionGranted,
  openCamera,
  setTorch,
  setZoom,
  stopStream,
  type CameraZoom,
  type LiveCamera,
} from '../media';

// `classifyCameraError` stays real: the failure path depends on it.
vi.mock(import('../media'), async (importOriginal) => ({
  ...(await importOriginal()),
  cameraPermissionGranted: vi.fn(),
  openCamera: vi.fn(),
  setTorch: vi.fn(),
  setZoom: vi.fn(),
  stopStream: vi.fn(),
}));

/** A stand-in stream. The effects only hand it onward. */
const stream = {} as MediaStream;

const zoom: CameraZoom = { min: 1, max: 8, step: 0.1, level: 1 };

const live: LiveCamera = { stream, torch: true, zoom };

const namedError = (name: string): Error => {
  const error = new Error(name);
  error.name = name;
  return error;
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('$liveCamera', () => {
  it('goes live, yielding the stream', async () => {
    vi.mocked(openCamera).mockResolvedValue(live);
    await using effects = createTestController();
    const camera = effects.use($camera);

    flush();
    await expect(effects.use($liveCamera)).resolves.toBe(stream);
    expect(camera).toMatchObject({
      status: 'streaming',
      torch: { supported: true, on: false },
      zoom,
    });
  });

  it('stops the stream on release', async () => {
    vi.mocked(openCamera).mockResolvedValue(live);
    await using effects = createTestController();

    {
      await using scope = effects.createScope();
      await scope.use($liveCamera);
      flush();
      expect(stopStream).not.toHaveBeenCalled();
    }

    flush();
    expect(stopStream).toHaveBeenCalledWith(stream);
  });

  it('stops a stream that lands after the release', async () => {
    const { promise, resolve } = Promise.withResolvers<LiveCamera>();
    vi.mocked(openCamera).mockReturnValue(promise);
    await using effects = createTestController();
    let computed;
    {
      await using scope = effects.createScope();
      computed = scope.use($liveCamera);
    }

    resolve(live);

    // The page went away while the permission prompt was still open. Its
    // value rejects, since nothing holds it any more.
    await expect(computed).rejects.toThrow('Released');

    expect(stopStream).toHaveBeenCalledWith(stream);
  });

  it('records a failed request, normalizing the cause for the UI', async () => {
    vi.mocked(openCamera).mockRejectedValue(namedError('NotAllowedError'));
    await using effects = createTestController();
    const camera = effects.use($camera);

    flush();
    await expect(effects.use($liveCamera)).resolves.toBeNull();
    expect(camera).toMatchObject({
      status: 'error',
      error: 'permission-denied',
    });
  });
});

describe('$autoStartScan', () => {
  /** A controller with the auto-start setting on, or off. */
  const createEffects = ({ autoStart } = { autoStart: true }) => {
    const effects = createTestController();
    effects.replace(
      $autoStart,
      task(async () => reactive(() => ({ enabled: autoStart }))),
    );

    return effects;
  };

  it('requests the camera when permission already stands', async () => {
    vi.mocked(cameraPermissionGranted).mockResolvedValue(true);
    await using effects = createEffects();
    const camera = effects.use($camera);

    await effects.use($autoStartScan);

    flush();
    expect(camera.status).toBe('requesting');
  });

  it('waits for a tap when the setting is off', async () => {
    vi.mocked(cameraPermissionGranted).mockResolvedValue(true);
    await using effects = createEffects({ autoStart: false });
    const camera = effects.use($camera);

    await effects.use($autoStartScan);

    flush();
    expect(camera.status).toBe('idle');
  });

  it('leaves the landing pitch up when permission is not granted', async () => {
    vi.mocked(cameraPermissionGranted).mockResolvedValue(false);
    await using effects = createEffects();
    const camera = effects.use($camera);

    await effects.use($autoStartScan);

    flush();
    expect(camera.status).toBe('idle');
  });

  it('leaves a session the user already moved on alone', async () => {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    vi.mocked(cameraPermissionGranted).mockReturnValue(promise);
    await using effects = createEffects();
    const camera = effects.use($camera);
    const cameraFailed = effects.use($cameraFailed);
    const autoStart = effects.use($autoStartScan);

    // A request failed while the probe was in flight.
    cameraFailed('no-camera');
    resolve(true);
    await autoStart;

    flush();
    expect(camera.status).toBe('error');
  });

  it('leaves a session the user already started alone', async () => {
    const { promise, resolve } = Promise.withResolvers<boolean>();
    vi.mocked(cameraPermissionGranted).mockReturnValue(promise);
    await using effects = createEffects();
    const camera = effects.use($camera);
    const scanRequested = effects.use($scanRequested);
    const cameraOpened = effects.use($cameraOpened);
    const autoStart = effects.use($autoStartScan);

    // The user tapped start, and the feed opened, while the probe ran.
    scanRequested();
    cameraOpened({ torch: false, zoom: null });
    resolve(true);
    await autoStart;

    flush();
    expect(camera.status).toBe('streaming');
  });
});

describe('$toggleTorch', () => {
  it('records the torch state the hardware confirmed', async () => {
    vi.mocked(openCamera).mockResolvedValue(live);
    vi.mocked(setTorch).mockResolvedValue(true);
    await using effects = createTestController();
    const camera = effects.use($camera);
    const toggleTorch = await effects.use($toggleTorch);

    await toggleTorch(true);

    flush();
    expect(setTorch).toHaveBeenCalledWith(stream, true);
    expect(camera.torch.on).toBe(true);
  });

  it('swallows a refused toggle, leaving the flag as it was', async () => {
    vi.mocked(openCamera).mockResolvedValue(live);
    vi.mocked(setTorch).mockRejectedValue(new Error('nope'));
    await using effects = createTestController();
    const camera = effects.use($camera);
    const toggleTorch = await effects.use($toggleTorch);

    flush();
    await expect(toggleTorch(true)).resolves.toBeUndefined();
    expect(camera.torch.on).toBe(false);
  });

  it('does nothing without a live stream', async () => {
    vi.mocked(openCamera).mockRejectedValue(namedError('NotFoundError'));
    await using effects = createTestController();
    const toggleTorch = await effects.use($toggleTorch);

    await toggleTorch(true);

    flush();
    expect(setTorch).not.toHaveBeenCalled();
  });
});

describe('$setZoom', () => {
  it('moves the level at once and zooms the camera', async () => {
    vi.mocked(openCamera).mockResolvedValue(live);
    vi.mocked(setZoom).mockResolvedValue();
    await using effects = createTestController();
    const camera = effects.use($camera);
    const zoomTo = await effects.use($setZoom);

    const zoomed = zoomTo(3);

    flush();
    expect(camera.zoom?.level).toBe(3);
    await zoomed;
    flush();
    expect(setZoom).toHaveBeenCalledWith(stream, 3);
  });

  it('skips the levels a drag overtook while the camera was busy', async () => {
    const first = Promise.withResolvers<void>();
    vi.mocked(openCamera).mockResolvedValue(live);
    vi.mocked(setZoom).mockReturnValueOnce(first.promise).mockResolvedValue();
    await using effects = createTestController();
    const camera = effects.use($camera);
    const zoomTo = await effects.use($setZoom);

    const zoomed = zoomTo(2);
    void zoomTo(3);
    void zoomTo(4);
    first.resolve();
    await zoomed;

    flush();
    expect(vi.mocked(setZoom).mock.calls).toEqual([
      [stream, 2],
      [stream, 4],
    ]);
    expect(camera.zoom?.level).toBe(4);
  });

  it('swallows a refused change and takes the next one', async () => {
    vi.mocked(openCamera).mockResolvedValue(live);
    vi.mocked(setZoom)
      .mockRejectedValueOnce(new Error('nope'))
      .mockResolvedValue();
    await using effects = createTestController();
    const zoomTo = await effects.use($setZoom);

    flush();
    await expect(zoomTo(2)).resolves.toBeUndefined();
    await zoomTo(3);

    flush();
    expect(setZoom).toHaveBeenLastCalledWith(stream, 3);
  });

  it('does nothing without a live stream', async () => {
    vi.mocked(openCamera).mockRejectedValue(namedError('NotFoundError'));
    await using effects = createTestController();
    const zoomTo = await effects.use($setZoom);

    await zoomTo(2);

    flush();
    expect(setZoom).not.toHaveBeenCalled();
  });
});

/** The session store and every command over it. */
const setup = async (effects: ReturnType<typeof createTestController>) => ({
  camera: effects.use($camera),
  scanRequested: effects.use($scanRequested),
  cameraOpened: effects.use($cameraOpened),
  cameraFailed: effects.use($cameraFailed),
  torchToggled: effects.use($torchToggled),
  zoomChanged: effects.use($zoomChanged),
  scanStopped: effects.use($scanStopped),
});

describe('$camera', () => {
  it('seeds an idle session', async () => {
    await using effects = createTestController();
    const camera = effects.use($camera);

    flush();
    expect(camera).toEqual({
      status: 'idle',
      error: null,
      torch: { supported: false, on: false },
      zoom: null,
    });
  });
});

describe('wantsCamera', () => {
  it.each([
    ['idle', false],
    ['requesting', true],
    ['streaming', true],
    ['error', false],
  ] as const)('is %s → %s', (status, expected) => {
    flush();
    expect(wantsCamera({ status })).toBe(expected);
  });
});

describe('$scanRequested', () => {
  it('marks the request under way', async () => {
    await using effects = createTestController();
    const { camera, scanRequested } = await setup(effects);

    scanRequested();

    flush();
    expect(camera.status).toBe('requesting');
  });

  it('clears a prior error so "try again" starts clean', async () => {
    await using effects = createTestController();
    const { camera, scanRequested, cameraFailed } = await setup(effects);
    cameraFailed('no-camera');

    scanRequested();

    flush();
    expect(camera).toMatchObject({ status: 'requesting', error: null });
  });

  it('leaves a live feed alone', async () => {
    await using effects = createTestController();
    const { camera, scanRequested, cameraOpened } = await setup(effects);
    scanRequested();
    cameraOpened({ torch: true, zoom });

    scanRequested();

    flush();
    expect(camera.status).toBe('streaming');
  });
});

describe('$cameraOpened', () => {
  it('goes live, recording the torch and defaulting it off', async () => {
    await using effects = createTestController();
    const { camera, cameraOpened } = await setup(effects);

    cameraOpened({ torch: true, zoom });

    flush();
    expect(camera).toMatchObject({
      status: 'streaming',
      torch: { supported: true, on: false },
    });
  });

  it('leaves the torch unsupported when the camera has none', async () => {
    await using effects = createTestController();
    const { camera, cameraOpened } = await setup(effects);

    cameraOpened({ torch: false, zoom: null });

    flush();
    expect(camera.torch.supported).toBe(false);
  });

  it("records the zoom range, leaving the caller's copy alone", async () => {
    await using effects = createTestController();
    const { camera, cameraOpened, zoomChanged } = await setup(effects);

    cameraOpened({ torch: false, zoom });
    zoomChanged(4);

    flush();
    expect(camera.zoom).toEqual({ ...zoom, level: 4 });
    expect(zoom.level).toBe(1);
  });
});

describe('$zoomChanged', () => {
  it('does nothing on a camera with no zoom', async () => {
    await using effects = createTestController();
    const { camera, cameraOpened, zoomChanged } = await setup(effects);
    cameraOpened({ torch: false, zoom: null });

    zoomChanged(4);

    flush();
    expect(camera.zoom).toBeNull();
  });
});

describe('$torchToggled', () => {
  it('records the confirmed torch state', async () => {
    await using effects = createTestController();
    const { camera, cameraOpened, torchToggled } = await setup(effects);
    cameraOpened({ torch: true, zoom });

    torchToggled(true);

    flush();
    expect(camera.torch.on).toBe(true);
  });
});

describe('$cameraFailed', () => {
  it('records the failure and resets the torch', async () => {
    await using effects = createTestController();
    const { camera, cameraOpened, cameraFailed } = await setup(effects);
    cameraOpened({ torch: true, zoom });

    cameraFailed('permission-denied');

    flush();
    expect(camera).toEqual({
      status: 'error',
      error: 'permission-denied',
      torch: { supported: false, on: false },
      zoom: null,
    });
  });
});

describe('$scanStopped', () => {
  it('returns to a clean idle state', async () => {
    await using effects = createTestController();
    const { camera, cameraOpened, torchToggled, scanStopped } =
      await setup(effects);
    cameraOpened({ torch: true, zoom });
    torchToggled(true);

    scanStopped();

    flush();
    expect(camera).toEqual({
      status: 'idle',
      error: null,
      torch: { supported: false, on: false },
      zoom: null,
    });
  });
});
