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
import { DeviceSession } from './features/device/device-session';
import { GroupsSession } from './features/groups/groups-session';
import { FeedSession } from './features/feed/feed-session';
import { pruneStaleOverrides } from './features/preferences/prune-overrides';
import { name } from './constants';

// Sources:
// - Favicon: https://icon-editor.psychollama.io/?icon=mdi%3Aswap-horizontal&pad=0
// - Maskable: https://icon-editor.psychollama.io/?icon=mdi%3Aswap-horizontal&pad=15&shape=square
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

            <ErrorBoundary
              fallback={(error, reset) => (
                <ErrorBoundaryFallback error={error()} reset={reset} />
              )}
            >
              <GroupsSession />
              <FeedSession />
              <DeviceSession />

              <Loading>{page.children}</Loading>
            </ErrorBoundary>

            <Devtools />
          </AppProvider>
        </EffectsRoot>
      )}
    </Router>
  );
}
