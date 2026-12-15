import { Match, onCleanup, Show, Switch, type Component } from 'solid-js';
import { useAction, useValue } from '@lib/effects-next/solid';
import { CameraSession } from './camera/camera-session';
import { Landing } from './landing';
import { ReaderError } from './reader-error';
import {
  $camera,
  $scanRequested,
  $scanStopped,
  wantsCamera,
} from './camera/camera';

/**
 * The scanner page, QR Kit's home. Drives a camera session: the landing
 * page opens the feed, which then takes over the viewport full-bleed with
 * a cancel control. Errors swap the landing copy for a recovery message. A recognized code
 * leaves for its result page.
 *
 * The camera is held only while the session wants it; releasing it stops
 * the stream. The decoder worker and the auto-start are held by the app
 * root, since both outlive this page.
 */
export const ScannerPage: Component = () => {
  const camera = useValue($camera);
  const start = useAction($scanRequested);
  const stop = useAction($scanStopped);

  // The session outlives this page, so leaving mid-scan (the back button,
  // say) has to end it. Otherwise it would still want the camera on the
  // next visit and reopen the feed unasked.
  onCleanup(() => {
    if (wantsCamera(camera())) void stop();
  });

  return (
    <>
      <Show when={wantsCamera(camera())}>
        <CameraSession />
      </Show>

      <Show when={camera().status !== 'streaming'}>
        <Switch>
          <Match when={camera().status === 'error' && camera().error}>
            {(kind) => (
              <ReaderError kind={kind()} onRetry={() => void start()} />
            )}
          </Match>
          <Match when={true}>
            <Landing
              requesting={camera().status === 'requesting'}
              onStart={() => void start()}
            />
          </Match>
        </Switch>
      </Show>
    </>
  );
};
