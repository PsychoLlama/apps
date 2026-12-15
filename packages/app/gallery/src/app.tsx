import '@lib/theme';

import { createRouter } from '@solidjs/router';
import { fileRoutes } from '@solidjs/router/fs';
import { pageRoutes } from 'virtual:file-routes';
import { Loading, onSettled } from 'solid-js';
import { EffectsRoot, ErrorBoundary } from '@lib/effects-next/solid';
import { installServiceWorker } from '@lib/service-worker/client';
import { ErrorBoundaryFallback } from '@lib/shell';
import { Branding } from '@lib/shell/branding';
import { ThemeMeta } from '@lib/theme/meta';
import { AppProvider, type AppConfig } from '@lib/shell/context';
import { name } from './constants';
import { runStartupTasks } from './startup-tasks';

// Sources:
// - Favicon: https://icon-editor.psychollama.io/?icon=mdi%3Abrush-variant&pad=5
import brandmarkSvg from './branding/brandmark.svg?url';
import touchIcon from './branding/brandmark.svg?to-png=180';

const config: AppConfig = { name };

/** Every page under `src/routes`, each in a chunk of its own. */
const Router = createRouter({ routes: fileRoutes(pageRoutes) });

export default function App() {
  onSettled(() => {
    runStartupTasks();
    installServiceWorker();
  });

  return (
    <Router>
      {(page) => (
        <EffectsRoot>
          <AppProvider value={config}>
            <Branding svg={brandmarkSvg} touchIcon={touchIcon} />
            <ThemeMeta />

            <ErrorBoundary
              fallback={(error, reset) => (
                <ErrorBoundaryFallback error={error()} reset={reset} />
              )}
            >
              <Loading>{page.children}</Loading>
            </ErrorBoundary>
          </AppProvider>
        </EffectsRoot>
      )}
    </Router>
  );
}
