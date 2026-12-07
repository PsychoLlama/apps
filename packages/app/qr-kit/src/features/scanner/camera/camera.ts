import { collect, resource } from '@lib/effects';
import { defineCommand, defineStore } from '@lib/state';
import { readAutoStart } from '../../preferences/auto-start';
import {
  cameraPermissionGranted,
  classifyCameraError,
  openCamera,
  setTorch,
  stopStream,
  type CameraErrorKind,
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
}

/** A fresh torch state. Each session gets its own — the store mutates it. */
const idleTorch = (): TorchState => ({ supported: false, on: false });

/** Lifecycle of the reader's camera session. */
export const $camera = defineStore<CameraState>(() => ({
  status: 'idle',
  error: null,
  torch: idleTorch(),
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
export const $scanRequested = defineCommand([$camera], (camera) => () => {
  if (wantsCamera(camera)) return;

  camera.status = 'requesting';
  camera.error = null;
});

/**
 * The camera opened; the feed is live, and `torch` says whether its camera
 * has one to control.
 */
export const $cameraOpened = defineCommand(
  [$camera],
  (camera) => (torch: boolean) => {
    camera.status = 'streaming';
    camera.error = null;
    camera.torch = { supported: torch, on: false };
  },
);

/** The camera request failed, with the cause normalized for the UI. */
export const $cameraFailed = defineCommand(
  [$camera],
  (camera) => (kind: CameraErrorKind) => {
    camera.status = 'error';
    camera.error = kind;
    camera.torch = idleTorch();
  },
);

/**
 * The torch's new state, as confirmed by the hardware. Only committed once
 * `applyConstraints` resolves, so a rejected toggle leaves the button
 * reflecting reality.
 */
export const $torchToggled = defineCommand(
  [$camera],
  (camera) => (on: boolean) => {
    camera.torch.on = on;
  },
);

/**
 * The scan ended, because the feed was dismissed or a code was
 * recognized. Back to the landing state; the camera is released along
 * with the session's want of it. A recognized code isn't kept here: it
 * goes to the result page by its address.
 */
export const $scanStopped = defineCommand([$camera], (camera) => () => {
  camera.status = 'idle';
  camera.error = null;
  camera.torch = idleTorch();
});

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
export const $liveCamera = collect(
  [$cameraOpened, $cameraFailed],
  async (cameraOpened, cameraFailed) => {
    try {
      const live = await openCamera();
      cameraOpened(live.torch);

      return resource<MediaStream | null, void>(live.stream, () =>
        stopStream(live.stream),
      );
    } catch (error) {
      // Reported by the platform, which has the context to describe it.
      cameraFailed(classifyCameraError(error));
      return resource<MediaStream | null, void>(null, () => {});
    }
  },
);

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
export const $autoStartScan = collect(
  [$camera, $scanRequested],
  async (camera, scanRequested) => {
    if (!(await readAutoStart())) return;
    if (!(await cameraPermissionGranted())) return;
    if (camera.status !== 'idle') return;

    scanRequested();
  },
);

/**
 * Toggle the torch on the live stream. The flag only advances once the
 * hardware confirms, so a rejected `applyConstraints` leaves the button
 * reflecting reality. Failures are swallowed: a torch that won't switch is a
 * degraded nicety, not an error worth surfacing.
 */
export const $toggleTorch = collect(
  [$liveCamera, $torchToggled],
  (stream, torchToggled) => async (on: boolean) => {
    if (!stream) return;

    try {
      torchToggled(await setTorch(stream, on));
    } catch {
      // Logged by the platform. Nothing changed, so nothing to commit.
    }
  },
);
