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
import { NavigationLogger } from './features/breadcrumbs/navigation-logger';
import { name } from './constants';
import { pruneStaleOverrides } from './features/preferences/prune-overrides';

// Sources:
// - Favicon: https://icon-editor.psychollama.io/?icon=mdi%3Aflask&pad=10
// - Maskable: https://icon-editor.psychollama.io/?icon=mdi%3Aflask&shape=square&pad=15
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

  // `EffectsRoot` sits above every `Loading`, so a boundary that is
  // waiting can't hold back its mount.
  return (
    <Router>
      {(page) => (
        <EffectsRoot>
          <AppProvider value={config}>
            <NavigationLogger />
            <Branding svg={brandmarkSvg} touchIcon={touchIcon} />
            <ThemeMeta />
            <PwaMeta />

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
