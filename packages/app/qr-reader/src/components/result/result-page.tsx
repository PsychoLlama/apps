import { createEffect, createMemo, Show, type Component } from 'solid-js';
import { useLocation, useNavigate } from '@solidjs/router';
import { useAction, useMounted } from '@lib/effects/solid';
import type { SiteHeaderCrumb } from '@lib/shell';
import { LinkButton } from '@lib/ui';
import { $loadResult } from '../../effects';
import { readResult } from '../../scan-url';
import { $scanRequested } from '../../state';
import { Message } from '../layout/message';
import { ReaderPage } from '../layout/reader-page';
import { ScanResult } from './scan-result';

/** Where the page sits under the app's root, for the header. */
const TRAIL: SiteHeaderCrumb[] = [{ label: 'Result' }];

/**
 * The result page: what one scanned code says. The scan comes from the
 * address (see `scan-url.ts`), so the page shows the same thing whether
 * it was reached from the scanner, the history, a bookmark, or a link
 * someone shared.
 *
 * Nothing here opens a link on its own. The address is anyone's to write,
 * and a page that followed its contents would turn our domain into a
 * redirect to wherever a stranger pointed it.
 */
export const ResultPage: Component = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const mounted = useMounted();
  const load = useAction($loadResult);
  const startScan = useAction($scanRequested);

  // The fragment never reaches the server, so the pre-render can't know
  // whether there's a scan. Nothing shows until the client can say.
  const scan = createMemo(() => (mounted() ? readResult(location.hash) : null));

  createEffect(() => {
    const requested = scan();
    if (requested) load(requested);
  });

  // The loaded result, but only while it's the one the address names. A
  // result for the previous address never shows under the next.
  const result = () => {
    const requested = scan();
    const loaded = load.latest;

    return requested &&
      loaded?.text === requested.text &&
      loaded.format === requested.format
      ? loaded
      : undefined;
  };

  // Ask for the camera, then go home, where the standing request opens
  // the scanner without another tap.
  const scanAgain = () => {
    startScan();
    navigate('/');
  };

  return (
    <Show when={mounted()}>
      <Show
        when={scan()}
        fallback={
          <ReaderPage
            trail={TRAIL}
            align="centered"
            action={
              <LinkButton
                testId="result-home"
                href="/"
                size={3}
                variant="soft"
                color="neutral"
              >
                Scan a code
              </LinkButton>
            }
          >
            <Message title="Nothing to show">
              This link doesn't contain a scanned code.
            </Message>
          </ReaderPage>
        }
      >
        <ReaderPage trail={TRAIL} align="top">
          <Show when={result()}>
            {(loaded) => (
              <ScanResult
                text={loaded().text}
                payload={loaded().payload}
                onRetry={scanAgain}
              />
            )}
          </Show>
        </ReaderPage>
      </Show>
    </Show>
  );
};
