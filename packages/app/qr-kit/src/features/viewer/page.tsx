import { createEffect, createMemo, Show, type Component } from 'solid-js';
import { useLocation, useNavigate } from '@solidjs/router';
import { useAction, useMounted } from '@lib/effects/solid';
import type { SiteHeaderCrumb } from '@lib/shell';
import { Button, LinkButton } from '@lib/ui';
import IconPencil from 'virtual:icons/mdi/pencil-outline';
import IconRefresh from 'virtual:icons/mdi/refresh';
import { $loadResult } from '../../effects';
import { readResult, readSource, type ResultSource } from './address';
import { $scanRequested } from '../../state';
import { Message } from '../../components/layout/message';
import { ReaderPage } from '../../components/layout/reader-page';
import { ScanResult } from './scan-result';

/** The page itself, last in the header's trail. */
const RESULT: SiteHeaderCrumb = { label: 'Result' };

/** The crumb back to each page a result can be reached from. */
const SOURCE_CRUMBS: Record<ResultSource, SiteHeaderCrumb> = {
  scan: { label: 'Scan', href: '/' },
  history: { label: 'History', href: '/history' },
  generate: { label: 'Generate', href: '/generate' },
};

/**
 * The result page: what one code says, and the code itself to scan off
 * the screen. The scan comes from the address (see `scan-url.ts`), so
 * the page shows the same thing whether it was reached from the scanner,
 * the generator, the history, a bookmark, or a link someone shared.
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

  // The way here, when the address names one, then the page itself. The
  // query string is known at pre-render, but only as it was built: empty.
  const source = () => (mounted() ? readSource(location.search) : null);

  const trail = (): SiteHeaderCrumb[] => {
    const from = source();

    return from ? [SOURCE_CRUMBS[from], RESULT] : [RESULT];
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
            trail={trail()}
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
        <ReaderPage trail={trail()} align="top">
          <Show when={result()}>
            {(loaded) => (
              <ScanResult
                text={loaded().text}
                payload={loaded().payload}
                code={loaded().code}
                action={
                  <Show
                    when={source() === 'generate'}
                    fallback={
                      <Button testId="scan-again" size={3} onClick={scanAgain}>
                        <IconRefresh
                          width="20"
                          height="20"
                          aria-hidden="true"
                        />
                        Scan again
                      </Button>
                    }
                  >
                    {/* The form still holds what was typed. */}
                    <LinkButton testId="edit-code" href="/generate" size={3}>
                      <IconPencil width="20" height="20" aria-hidden="true" />
                      Edit
                    </LinkButton>
                  </Show>
                }
              />
            )}
          </Show>
        </ReaderPage>
      </Show>
    </Show>
  );
};
