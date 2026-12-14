import '@lib/theme';

import { MetaProvider } from '@solidjs/meta';
import { Router } from '@solidjs/router';
import { pageRoutes } from 'virtual:file-routes';
import { ErrorBoundary, onMount, Suspense } from 'solid-js';
import { EffectsRoot } from '@lib/effects/solid';
import { FileRoutes } from '@lib/solid-compat/file-routes';
import { ErrorBoundaryFallback } from '@lib/shell';
import { Branding } from '@lib/shell/branding';
import { ThemeMeta } from '@lib/theme/meta';
import { PwaMeta } from '@lib/shell/pwa';
import { AppProvider, type AppConfig } from '@lib/shell/context';
import { installServiceWorker } from '@lib/service-worker/client';
import { DraftSession } from './features/generator/draft-session';
import { ScannerSession } from './features/scanner/scanner-session';
import { DecoderWorker } from './features/decoder/decoder-worker';
import { name } from './constants';
import { pruneStaleOverrides } from './features/preferences/prune-overrides';

// Sources:
// - Favicon: https://icon-editor.psychollama.io/?icon=mdi%3Aqrcode&pad=5
// - Maskable: https://icon-editor.psychollama.io/?icon=mdi%3Aqrcode&shape=square&pad=15
import brandmarkSvg from './branding/brandmark.svg?url';
import touchIcon from './branding/brandmark.svg?to-png=180';

const config: AppConfig = { name };

export default function App() {
  return (
    <Router
      root={(props) => {
        onMount(pruneStaleOverrides);
        onMount(installServiceWorker);

        return (
          <EffectsRoot>
            <AppProvider value={config}>
              <MetaProvider>
                <Branding svg={brandmarkSvg} touchIcon={touchIcon} />
                <ThemeMeta />
                <PwaMeta />
                <DecoderWorker />
                <ScannerSession />
                <DraftSession />

                <ErrorBoundary
                  fallback={(error: unknown, reset) => (
                    <ErrorBoundaryFallback error={error} reset={reset} />
                  )}
                >
                  <Suspense>{props.children}</Suspense>
                </ErrorBoundary>
              </MetaProvider>
            </AppProvider>
          </EffectsRoot>
        );
      }}
    >
      <FileRoutes entries={pageRoutes} />
    </Router>
  );
}
