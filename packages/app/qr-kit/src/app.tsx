import '@lib/theme';

import { createRouter } from '@solidjs/router';
import { fileRoutes } from '@solidjs/router/fs';
import { pageRoutes } from 'virtual:file-routes';
import { Loading, onSettled } from 'solid-js';
import { EffectsRoot, ErrorBoundary } from '@lib/effects/solid';
import { Devtools } from '@kit/devtools';
import { ErrorBoundaryFallback } from '@kit/shell';
import { Branding } from '@kit/shell/branding';
import { ThemeMeta } from '@lib/theme/meta';
import { PwaMeta } from '@kit/shell/pwa';
import { AppProvider, type AppConfig } from '@kit/shell/context';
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

/** Every page under `src/routes`, each in a chunk of its own. */
const Router = createRouter({ routes: fileRoutes(pageRoutes) });

export default function App() {
  onSettled(() => {
    pruneStaleOverrides();
    installServiceWorker();
  });

  return (
    <Router>
      {(page) => (
        <EffectsRoot>
          <AppProvider value={config}>
            <Branding svg={brandmarkSvg} touchIcon={touchIcon} />
            <ThemeMeta />
            <PwaMeta />
            <DecoderWorker />
            <ScannerSession />
            <DraftSession />

            <ErrorBoundary
              fallback={(error, reset) => (
                <ErrorBoundaryFallback error={error()} reset={reset} />
              )}
            >
              <Loading>{page.children}</Loading>
            </ErrorBoundary>

            <Devtools />
          </AppProvider>
        </EffectsRoot>
      )}
    </Router>
  );
}
