import { Match, onCleanup, Show, Switch } from 'solid-js';
import { useAction, useClientValue, useValue } from '@lib/effects/solid';
import { CameraSession } from '../components/camera-session';
import { Landing } from '../components/landing';
import { ReaderError } from '../components/reader-error';
import { ReaderPage } from '../components/reader-page';
import { ScanResult } from '../components/scan-result';
import { $decoder } from '../effects';
import { $camera, $scanRequested, $scanStopped, wantsCamera } from '../state';

/**
 * QR Reader home. Drives a camera session: the landing page opens the feed,
 * which then takes over the viewport full-bleed with a cancel control.
 * Errors swap the landing copy for a recovery message. On a recognized
 * code the result surface replaces the feed, showing the raw payload with
 * a control to scan again.
 *
 * Holding the plans is the only lifecycle wiring here: the camera is held
 * while the session wants it, and the decoder worker for the whole page.
 * Releasing them stops the stream and terminates the worker.
 */
const QrReader = () => {
  const camera = useValue($camera);
  const start = useAction($scanRequested);

  const stop = useAction($scanStopped);

  // The worker can't run during SSG, so it starts once the client mounts.
  // It's independent of the camera: the feed is usable whether or not the
  // decoder has landed, and vice versa. The worker is warm by the time the
  // camera goes live, and outlives camera sessions.
  useClientValue($decoder);

  // The session outlives this page, so leaving mid-scan (the back button,
  // say) has to end it. Otherwise it would still want the camera on the
  // next visit and reopen the feed unasked.
  onCleanup(() => {
    if (wantsCamera(camera())) stop();
  });

  return (
    <>
      <Show when={wantsCamera(camera())}>
        <CameraSession />
      </Show>

      <Show when={camera().status !== 'streaming'}>
        <Switch>
          <Match when={camera().result}>
            {(result) => (
              <ReaderPage align="top">
                <ScanResult
                  text={result().text}
                  payload={result().payload}
                  onRetry={start}
                />
              </ReaderPage>
            )}
          </Match>
          <Match when={camera().status === 'error' && camera().error}>
            {(kind) => <ReaderError kind={kind()} onRetry={start} />}
          </Match>
          <Match when={true}>
            <Landing
              requesting={camera().status === 'requesting'}
              onStart={start}
            />
          </Match>
        </Switch>
      </Show>
    </>
  );
};

export default QrReader;
