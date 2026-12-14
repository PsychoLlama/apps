import '@lib/theme';

import { MetaProvider } from '@solidjs/meta';
import { Router } from '@solidjs/router';
import { pageRoutes } from 'virtual:file-routes';
import { ErrorBoundary, onMount, Suspense } from 'solid-js';
import { EffectsRoot } from '@lib/effects/solid';
import { FileRoutes } from '@lib/solid-compat/file-routes';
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

export default function App() {
  return (
    <Router
      root={(props) => {
        onMount(runStartupTasks);
        onMount(installServiceWorker);

        return (
          <EffectsRoot>
            <AppProvider value={config}>
              <MetaProvider>
                <Branding svg={brandmarkSvg} touchIcon={touchIcon} />
                <ThemeMeta />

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
