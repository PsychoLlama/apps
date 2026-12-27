import { onSettled, Show, type Component } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { useAction, useClientValue } from '@lib/effects/solid';
import { Flex, IconButton, Slider } from '@lib/ui';
import IconClose from 'virtual:icons/mdi/close';
import IconFlashlight from 'virtual:icons/mdi/flashlight';
import IconFlashlightOff from 'virtual:icons/mdi/flashlight-off';
import IconMinus from 'virtual:icons/mdi/minus';
import IconPlus from 'virtual:icons/mdi/plus';
import { $finishScan } from '../finish-scan';
import * as css from './camera-view.css';
import { $railUpright } from './control-rail';
import type { CameraZoom } from './media';
import { DecodeLoop } from '../capture/decode-loop';
import { createLogger, toError } from '@lib/observability';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

interface CameraViewProps {
  /** The live stream to render. Stable for the life of the session. */
  stream: MediaStream;

  /** Invoked when the user dismisses the feed. */
  onCancel: () => void;

  /** Whether the device exposes a torch — gates the control's visibility. */
  torchSupported: boolean;

  /** Whether the torch is currently lit. */
  torchOn: boolean;

  /** Toggle the torch on or off. */
  onToggleTorch: () => void;

  /** The camera's zoom range and level. `null` hides the control. */
  zoom: CameraZoom | null;

  /** Zoom the camera to a level inside its range. */
  onZoom: (level: number) => void;
}

/**
 * Full-viewport live camera feed with an overlaid cancel control. Runs
 * the decode loop once the decoder is live: each sampled frame is grabbed
 * as an `ImageBitmap` and handed to the decoder worker, one in flight at a
 * time. On the first hit it finalizes the scan, which releases the camera
 * and leaves for the code's result page.
 */
export const CameraView: Component<CameraViewProps> = (props) => {
  const [finishScan] = useAction($finishScan);
  const navigate = useNavigate();
  const railUpright = useClientValue($railUpright);

  // Assigned by the ref, before anything below reads it.
  let videoEl!: HTMLVideoElement;

  onSettled(() => {
    // Attach the stream here, not in the ref: WebKit drops `srcObject` set
    // on a detached element, leaving the feed with no source and play()
    // rejecting. Setting it once the element is connected makes it stick.
    videoEl.srcObject = props.stream;

    // Escape dismisses the feed, as it would any full-screen overlay.
    // Listening on the document covers a session that auto-started, where
    // nothing inside the feed has focus yet.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') props.onCancel();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  });

  return (
    <Flex
      as="section"
      class={css.viewport}
      // The stage is an opaque dark surface in *both* page themes (black
      // backdrop + dimmed feed), so force the dark color scheme on the
      // subtree. Overlay controls resolve their color *and* structural
      // (shadow/filter) tokens to the dark-mode values and stay legible —
      // otherwise a light-theme `neutral` button paints dark-on-dark.
      data-color-scheme="dark"
    >
      <video
        autoplay
        playsinline
        data-testid="camera-feed"
        aria-label="Live camera feed"
        class={css.video}
        onLoadedMetadata={(event) => {
          // Play once the freshly attached stream is playable. A
          // synchronous attempt right after assigning `srcObject` loses
          // the race on iOS — the source isn't ready yet — so wait for
          // the metadata to land.
          void event.currentTarget.play().then(
            () => logger.debug('Camera feed playing.'),
            (error) =>
              logger.warn('Camera feed failed to play.', {
                error: toError(error),
              }),
          );
        }}
        ref={(video) => {
          videoEl = video;

          // Set as DOM properties, before insertion: the `muted` attribute
          // is ignored by autoplay gating (iOS Safari especially) — only
          // the property mutes — and both flags must be in place before the
          // element goes live to keep unattended autoplay allowed.
          video.muted = true;

          // srcObject and play() wait for onSettled, once the element is
          // attached — WebKit drops srcObject set on a detached element.
        }}
      />

      <Flex
        as="div"
        testId="scan-reticle"
        aria-hidden="true"
        class={css.reticle}
      >
        <Flex as="div" class={css.corners.topLeft} />
        <Flex as="div" class={css.corners.topRight} />
        <Flex as="div" class={css.corners.bottomLeft} />
        <Flex as="div" class={css.corners.bottomRight} />
      </Flex>

      {/* The feed shows while the decoder is still warming up; sampling
          starts the moment it's live. */}
      <DecodeLoop
        video={videoEl}
        onHit={(result) => finishScan(result, navigate)}
      />

      <Flex as="div" testId="reader-controls" class={css.controls}>
        <Flex as="div" class={css.buttons}>
          <IconButton
            testId="cancel-scanning"
            aria-label="Cancel"
            size={3}
            variant="outline"
            color="neutral"
            radius="full"
            onClick={() => props.onCancel()}
          >
            <IconClose width="24" height="24" aria-hidden="true" />
          </IconButton>

          <Show when={props.torchSupported}>
            <IconButton
              testId="toggle-torch"
              aria-label="Toggle flash"
              aria-pressed={props.torchOn ? 'true' : 'false'}
              size={3}
              variant="outline"
              color={props.torchOn ? 'accent' : 'neutral'}
              radius="full"
              onClick={() => props.onToggleTorch()}
            >
              <Show
                when={props.torchOn}
                fallback={
                  <IconFlashlightOff
                    width="24"
                    height="24"
                    aria-hidden="true"
                  />
                }
              >
                <IconFlashlight width="24" height="24" aria-hidden="true" />
              </Show>
            </IconButton>
          </Show>
        </Flex>

        <Show when={props.zoom}>
          {(zoom) => (
            <Flex as="div" class={css.zoom}>
              <IconMinus
                class={css.zoomIcon}
                width="24"
                height="24"
                aria-hidden="true"
              />
              <Slider
                testId="zoom"
                aria-label="Zoom"
                size={3}
                orientation={railUpright() ? 'vertical' : 'horizontal'}
                min={zoom().min}
                max={zoom().max}
                step={zoom().step}
                value={[zoom().level]}
                onValueChange={([level]) => {
                  if (level !== undefined) props.onZoom(level);
                }}
              />
              <IconPlus
                class={css.zoomIcon}
                width="24"
                height="24"
                aria-hidden="true"
              />
            </Flex>
          )}
        </Show>
      </Flex>
    </Flex>
  );
};
