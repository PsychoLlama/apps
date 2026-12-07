import MediaDevices, { supportsMediaDevices } from 'media-devices';
import {
  CameraError,
  cameraPermissionGranted,
  classifyCameraError,
  openCamera,
  readZoom,
  setTorch,
  setZoom,
  stopStream,
  supportsTorch,
} from '../media';

vi.mock('media-devices', () => ({
  default: { getUserMedia: vi.fn() },
  supportsMediaDevices: vi.fn(() => true),
}));

const fakeStream = (tracks: Array<{ stop: ReturnType<typeof vi.fn> }>) =>
  ({
    getTracks: () => tracks,
    getVideoTracks: () => [],
  }) as unknown as MediaStream;

/** A stream whose sole video track reports the given capabilities. */
const streamWithVideoTrack = (track: object): MediaStream =>
  ({
    getTracks: () => [],
    getVideoTracks: () => [track],
  }) as unknown as MediaStream;

/** Build an Error carrying a specific `name`, the signal we classify on. */
const namedError = (name: string): Error => {
  const error = new Error(name);
  error.name = name;
  return error;
};

describe('classifyCameraError', () => {
  it('maps permission rejections to permission-denied', () => {
    expect(classifyCameraError(namedError('NotAllowedError'))).toBe(
      'permission-denied',
    );
    expect(classifyCameraError(namedError('SecurityError'))).toBe(
      'permission-denied',
    );
  });

  it('maps missing / over-constrained devices to no-camera', () => {
    expect(classifyCameraError(namedError('NotFoundError'))).toBe('no-camera');
    expect(classifyCameraError(namedError('OverconstrainedError'))).toBe(
      'no-camera',
    );
  });

  it('passes through a CameraError kind verbatim', () => {
    expect(classifyCameraError(new CameraError('unsupported'))).toBe(
      'unsupported',
    );
  });

  it('falls back to unknown for anything unrecognized', () => {
    expect(classifyCameraError(namedError('TeapotError'))).toBe('unknown');
    expect(classifyCameraError('not an error at all')).toBe('unknown');
  });
});

describe('cameraPermissionGranted', () => {
  const originalPermissions = navigator.permissions;

  const stubPermissions = (permissions: unknown) => {
    Object.defineProperty(navigator, 'permissions', {
      value: permissions,
      configurable: true,
    });
  };

  afterEach(() => stubPermissions(originalPermissions));

  it('is true when the camera permission is granted', async () => {
    const query = vi.fn().mockResolvedValue({ state: 'granted' });
    stubPermissions({ query });

    await expect(cameraPermissionGranted()).resolves.toBe(true);
    expect(query).toHaveBeenCalledWith({ name: 'camera' });
  });

  it('is false when the grant is still pending or denied', async () => {
    stubPermissions({ query: vi.fn().mockResolvedValue({ state: 'prompt' }) });
    await expect(cameraPermissionGranted()).resolves.toBe(false);

    stubPermissions({ query: vi.fn().mockResolvedValue({ state: 'denied' }) });
    await expect(cameraPermissionGranted()).resolves.toBe(false);
  });

  it('is false when the Permissions API is absent', async () => {
    stubPermissions(undefined);
    await expect(cameraPermissionGranted()).resolves.toBe(false);
  });

  it('is false when querying the camera permission throws (e.g. Firefox)', async () => {
    stubPermissions({
      query: vi.fn().mockRejectedValue(new TypeError('unsupported name')),
    });
    await expect(cameraPermissionGranted()).resolves.toBe(false);
  });
});

describe('stopStream', () => {
  it('stops every track on the stream', () => {
    const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }];

    stopStream(fakeStream(tracks));

    expect(tracks[0].stop).toHaveBeenCalledOnce();
    expect(tracks[1].stop).toHaveBeenCalledOnce();
  });
});

describe('openCamera', () => {
  it('resolves with the live stream and what its camera can do', async () => {
    const stream = streamWithVideoTrack({
      getCapabilities: () => ({
        torch: true,
        zoom: { min: 1, max: 4, step: 0.5 },
      }),
      getSettings: () => ({ zoom: 1 }),
    });
    vi.mocked(MediaDevices.getUserMedia).mockResolvedValueOnce(stream);

    await expect(openCamera()).resolves.toEqual({
      stream,
      torch: true,
      zoom: { min: 1, max: 4, step: 0.5, level: 1 },
    });
  });

  it('rejects when the browser has no camera API', async () => {
    vi.mocked(supportsMediaDevices).mockReturnValueOnce(false);

    await expect(openCamera()).rejects.toThrow(CameraError);
  });
});

describe('supportsTorch', () => {
  it('is true when the video track reports a torch capability', () => {
    const stream = streamWithVideoTrack({
      getCapabilities: () => ({ torch: true }),
    });
    expect(supportsTorch(stream)).toBe(true);
  });

  it('is false when capabilities omit a torch', () => {
    const stream = streamWithVideoTrack({ getCapabilities: () => ({}) });
    expect(supportsTorch(stream)).toBe(false);
  });

  it('is false when the engine lacks getCapabilities', () => {
    const stream = streamWithVideoTrack({});
    expect(supportsTorch(stream)).toBe(false);
  });

  it('is false when there is no video track', () => {
    const stream = { getVideoTracks: () => [] } as unknown as MediaStream;
    expect(supportsTorch(stream)).toBe(false);
  });
});

describe('readZoom', () => {
  /** A stream whose camera reports the given zoom range and level. */
  const zoomable = (zoom: MediaSettingsRange, level?: number) =>
    streamWithVideoTrack({
      getCapabilities: () => ({ zoom }),
      getSettings: () => ({ zoom: level }),
    });

  it('reads the range and the current level', () => {
    expect(readZoom(zoomable({ min: 1, max: 5, step: 0.1 }, 2))).toEqual({
      min: 1,
      max: 5,
      step: 0.1,
      level: 2,
    });
  });

  it('caps a range that runs past what the sensor can resolve', () => {
    expect(readZoom(zoomable({ min: 1, max: 100, step: 0.1 }, 1))?.max).toBe(8);
    expect(readZoom(zoomable({ min: 0.5, max: 100, step: 0.1 }, 1))?.max).toBe(
      4,
    );
  });

  it('assumes a step and a level the camera leaves out', () => {
    expect(readZoom(zoomable({ min: 1, max: 5 }))).toMatchObject({
      step: 0.1,
      level: 1,
    });
    expect(readZoom(zoomable({ min: 1, max: 5, step: 0 }, 1))?.step).toBe(0.1);
  });

  it.each([
    ['capabilities omit zoom', { getCapabilities: () => ({}) }],
    ['the engine lacks getCapabilities', {}],
    [
      'the range has nowhere to go',
      { getCapabilities: () => ({ zoom: { min: 1, max: 1, step: 0 } }) },
    ],
    [
      'the range is missing a bound',
      { getCapabilities: () => ({ zoom: { min: 1 } }) },
    ],
  ])('is null when %s', (_case, track) => {
    expect(readZoom(streamWithVideoTrack(track))).toBeNull();
  });

  it('is null when there is no video track', () => {
    const stream = { getVideoTracks: () => [] } as unknown as MediaStream;
    expect(readZoom(stream)).toBeNull();
  });
});

describe('setTorch', () => {
  it('applies the torch constraint and resolves with the requested state', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const stream = streamWithVideoTrack({ applyConstraints });

    await expect(setTorch(stream, true)).resolves.toBe(true);
    expect(applyConstraints).toHaveBeenCalledWith({
      advanced: [{ torch: true }],
    });
  });

  it('is a no-op resolving with the request when there is no video track', async () => {
    const stream = { getVideoTracks: () => [] } as unknown as MediaStream;
    await expect(setTorch(stream, true)).resolves.toBe(true);
  });

  it('rejects when the hardware refuses the constraint', async () => {
    const stream = streamWithVideoTrack({
      applyConstraints: vi.fn().mockRejectedValue(new Error('nope')),
    });

    await expect(setTorch(stream, true)).rejects.toThrow('nope');
  });
});

describe('setZoom', () => {
  it('applies the zoom constraint', async () => {
    const applyConstraints = vi.fn().mockResolvedValue(undefined);
    const stream = streamWithVideoTrack({ applyConstraints });

    await setZoom(stream, 2.5);

    expect(applyConstraints).toHaveBeenCalledWith({
      advanced: [{ zoom: 2.5 }],
    });
  });

  it('is a no-op when there is no video track', async () => {
    const stream = { getVideoTracks: () => [] } as unknown as MediaStream;
    await expect(setZoom(stream, 2)).resolves.toBeUndefined();
  });

  it('rejects when the hardware refuses the constraint', async () => {
    const stream = streamWithVideoTrack({
      applyConstraints: vi.fn().mockRejectedValue(new Error('nope')),
    });

    await expect(setZoom(stream, 2)).rejects.toThrow('nope');
  });
});
