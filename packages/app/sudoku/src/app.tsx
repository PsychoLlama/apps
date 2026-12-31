import '@lib/theme';

import { createRouter, eagerPreload } from '@solidjs/router';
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
import { name } from './constants';
import { pruneStaleOverrides } from './features/preferences/prune-overrides';
import { PuzzleStock } from './features/puzzles/puzzle-stock';

// Sources:
// - Favicon: https://icon-editor.psychollama.io/?icon=mdi%3Adots-grid&pad=0
// - Maskable: https://icon-editor.psychollama.io/?icon=mdi%3Adots-grid&shape=square&pad=10
import brandmarkSvg from './branding/brandmark.svg?url';
import touchIcon from './branding/brandmark.svg?to-png=180';

const config: AppConfig = { name };

/**
 * Every page under `src/routes`, each in a chunk of its own. Linked pages
 * load once the browser is idle, so going to one doesn't wait on its code.
 */
const Router = createRouter({
  routes: fileRoutes(pageRoutes),
  preloadLinks: eagerPreload({ all: true }),
});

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
            <PuzzleStock />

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
