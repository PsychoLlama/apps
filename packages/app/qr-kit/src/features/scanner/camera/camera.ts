import {
  gather,
  seq,
  task,
  withTeardown,
  type ValueOf,
} from '@lib/effects-next';
import { defineCommand, defineStore } from '@lib/state-next';
import { readAutoStart } from '../../preferences/auto-start';
import {
  cameraPermissionGranted,
  classifyCameraError,
  openCamera,
  setTorch,
  setZoom,
  stopStream,
  type CameraErrorKind,
  type CameraZoom,
  type LiveCamera,
} from './media';

/**
 * Lifecycle of the camera session backing the reader.
 *
 * - `idle` — no stream; the landing page invites the user to start.
 * - `requesting` — `getUserMedia` is in flight, awaiting the permission
 *   prompt and hardware spin-up.
 * - `streaming` — a live stream is attached and rendered full-viewport.
 * - `error` — the request failed; `error` carries the reason.
 */
export type ReaderStatus = 'idle' | 'requesting' | 'streaming' | 'error';

/**
 * Torch (camera flash) control for the live stream. Populated when a
 * stream goes live; only Android Chromium exposes a controllable torch
 * today, so `supported` stays false everywhere else and the UI hides the
 * control rather than offering a dead button.
 */
export interface TorchState {
  /** Whether the active camera exposes a controllable torch. */
  supported: boolean;

  /** Whether the torch is currently lit. */
  on: boolean;
}

/** Camera session state for the reader. */
export interface CameraState {
  /** Where the session sits in its lifecycle. */
  status: ReaderStatus;

  /** Failure reason while `status === 'error'`, else `null`. */
  error: CameraErrorKind | null;

  /** Torch availability and state for the live stream. */
  torch: TorchState;

  /**
   * Zoom range and level for the live stream, or `null` when its camera
   * can't be zoomed. The UI hides the control then.
   */
  zoom: CameraZoom | null;
}

/** A fresh torch state. Each session gets its own — the store mutates it. */
const idleTorch = (): TorchState => ({ supported: false, on: false });

/** Lifecycle of the reader's camera session. */
export const $camera = defineStore<CameraState>(() => ({
  status: 'idle',
  error: null,
  torch: idleTorch(),
  zoom: null,
}));

/**
 * Whether the session wants the camera: a request is under way or the feed
 * is live. Whoever holds the stream holds it for exactly this long.
 */
export const wantsCamera = (camera: { readonly status: ReaderStatus }) =>
  camera.status === 'requesting' || camera.status === 'streaming';

/**
 * A camera request got under way. Clears the prior error so "try again"
 * starts from a clean slate. Ignored while
 * the camera is already wanted, so a second tap can't restart a live feed.
 */
export const $scanRequested = defineCommand([$camera], ([, write]) => () => {
  write((camera) => {
    if (wantsCamera(camera)) return;

    camera.status = 'requesting';
    camera.error = null;
  });
});

/**
 * The camera opened; the feed is live. `live` says what its camera has to
 * control: a torch, a zoom range.
 */
export const $cameraOpened = defineCommand(
  [$camera],
  ([, write]) =>
    (live: Pick<LiveCamera, 'torch' | 'zoom'>) => {
      write((camera) => {
        camera.status = 'streaming';
        camera.error = null;
        camera.torch = { supported: live.torch, on: false };

        // A copy: the store mutates its level.
        camera.zoom = live.zoom && { ...live.zoom };
      });
    },
);

/** The camera request failed, with the cause normalized for the UI. */
export const $cameraFailed = defineCommand(
  [$camera],
  ([, write]) =>
    (kind: CameraErrorKind) => {
      write((camera) => {
        camera.status = 'error';
        camera.error = kind;
        camera.torch = idleTorch();
        camera.zoom = null;
      });
    },
);

/**
 * The torch's new state, as confirmed by the hardware. Only committed once
 * `applyConstraints` resolves, so a rejected toggle leaves the button
 * reflecting reality.
 */
export const $torchToggled = defineCommand(
  [$camera],
  ([, write]) =>
    (on: boolean) => {
      write((camera) => {
        camera.torch.on = on;
      });
    },
);

/**
 * The zoom level the user asked for. Committed as they drag, ahead of the
 * hardware, so the slider tracks the finger. Ignored on a camera with no
 * zoom.
 */
export const $zoomChanged = defineCommand(
  [$camera],
  ([, write]) =>
    (level: number) => {
      write((camera) => {
        if (camera.zoom) camera.zoom.level = level;
      });
    },
);

/**
 * The scan ended, because the feed was dismissed or a code was
 * recognized. Back to the landing state; the camera is released along
 * with the session's want of it. A recognized code isn't kept here: it
 * goes to the result page by its address.
 */
export const $scanStopped = defineCommand([$camera], ([, write]) => () => {
  write((camera) => {
    camera.status = 'idle';
    camera.error = null;
    camera.torch = idleTorch();
    camera.zoom = null;
  });
});

const cameraOutcomes = gather([$cameraOpened, $cameraFailed]);

/**
 * Open the camera for as long as the plan is held, yielding the live
 * stream, or `null` if the request failed. Either outcome lands on
 * `$camera` (`streaming` or `error`), since the UI renders both.
 *
 * Hold it while {@link wantsCamera} is true. Leaving that state, whether by
 * a cancel, a hit, or the page going away, releases it, which stops the
 * stream. A permission prompt that resolves after the release is stopped
 * the same way: the release waits for the request to settle.
 */
export const $liveCamera = seq([
  cameraOutcomes,
  task(async ([cameraOpened, cameraFailed]: ValueOf<typeof cameraOutcomes>) => {
    try {
      const live = await openCamera();
      cameraOpened(live);

      return withTeardown<MediaStream | null, void>(live.stream, () =>
        stopStream(live.stream),
      );
    } catch (error) {
      // Reported by `media.ts`, which has the context to describe it.
      cameraFailed(classifyCameraError(error));
      return null;
    }
  }),
]);

const session = gather([$camera, $scanRequested]);

/**
 * Request the camera unprompted when the app loads, skipping the landing
 * page. Only where the auto-start setting is on and camera permission
 * already stands, so it never raises a prompt nobody asked for.
 * Client-only: neither check can run during pre-render.
 *
 * Both checks resolve async, so the session is checked afterwards: a user
 * who started or hit an error in the meantime has moved it on, and
 * reopening the camera under them would be an unasked-for surprise. Only a
 * still-idle session auto-starts.
 */
export const $autoStartScan = seq([
  session,
  task(async ([camera, scanRequested]: ValueOf<typeof session>) => {
    if (!(await readAutoStart())) return;
    if (!(await cameraPermissionGranted())) return;
    if (camera.status !== 'idle') return;

    scanRequested();
  }),
]);

const torch = gather([$liveCamera, $torchToggled]);

/**
 * Toggle the torch on the live stream. The flag only advances once the
 * hardware confirms, so a rejected `applyConstraints` leaves the button
 * reflecting reality. Failures are swallowed: a torch that won't switch is a
 * degraded nicety, not an error worth surfacing.
 */
export const $toggleTorch = seq([
  torch,
  task(
    ([stream, torchToggled]: ValueOf<typeof torch>) =>
      async (on: boolean) => {
        if (!stream) return;

        try {
          torchToggled(await setTorch(stream, on));
        } catch {
          // Logged by `media.ts`. Nothing changed, so nothing to commit.
        }
      },
  ),
]);

const zoom = gather([$liveCamera, $zoomChanged]);

/**
 * Zoom the live stream's camera. The level lands on `$camera` at once and
 * the hardware follows: a drag asks for levels faster than a camera
 * applies them, so only the newest waits its turn and the ones it
 * overtook are dropped. Failures are swallowed, as with the torch.
 */
export const $setZoom = seq([
  zoom,
  task(([stream, zoomChanged]: ValueOf<typeof zoom>) => {
    let wanted: number | null = null;
    let applying = false;

    return async (level: number) => {
      if (!stream) return;

      zoomChanged(level);
      wanted = level;
      if (applying) return;

      applying = true;
      try {
        while (wanted !== null) {
          const next = wanted;
          wanted = null;
          await setZoom(stream, next);
        }
      } catch {
        // Logged by `media.ts`. The next change tries again.
      } finally {
        applying = false;
      }
    };
  }),
]);
