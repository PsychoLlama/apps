import { Show, type Component } from 'solid-js';
import { useAction, useClientValue, useValue } from '@lib/effects-next/solid';
import {
  $camera,
  $liveCamera,
  $scanStopped,
  $setZoom,
  $toggleTorch,
} from './camera';
import { CameraView } from './camera-view';

/**
 * Holds the camera for as long as it's mounted, rendering the live feed
 * once it opens and nothing before. Mount it while the session wants the
 * camera; unmounting is what releases it.
 */
export const CameraSession: Component = () => {
  const camera = useValue($camera);
  const stream = useClientValue($liveCamera);
  const stopScan = useAction($scanStopped);
  const toggleTorch = useAction($toggleTorch);
  const setZoom = useAction($setZoom);

  return (
    // A failed request yields no stream, and lands as `error` on the
    // session, which unmounts this.
    <Show when={stream()}>
      {(live) => (
        <CameraView
          stream={live()}
          onCancel={() => void stopScan()}
          torchSupported={camera().torch.supported}
          torchOn={camera().torch.on}
          onToggleTorch={() => void toggleTorch(!camera().torch.on)}
          zoom={camera().zoom}
          onZoom={(level) => void setZoom(level)}
        />
      )}
    </Show>
  );
};
