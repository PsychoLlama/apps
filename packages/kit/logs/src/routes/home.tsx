import { Match, Show, Switch } from 'solid-js';
import { useClientValue } from '@lib/effects/solid';
import { EmptyState } from '../components/empty-state';
import { LoadingState } from '../components/loading-state';
import { LogPanel } from '../components/log-panel';
import { LogsView } from '../components/logs-view';
import { $archivedLogs } from '../effects';

/**
 * The log archive at `/logs`. Reads this device's persisted sessions from
 * IndexedDB on mount (client-only — the store is empty at SSG prerender) and
 * renders the matching state: a skeleton while the read is in flight, an
 * empty-state callout when the archive is genuinely empty, otherwise the
 * {@link LogPanel}. A failed read reaches the error boundary.
 */
const LogList = () => {
  const logs = useClientValue($archivedLogs);

  return (
    <LogsView trail={[{ label: 'Logs' }]}>
      <Show when={logs() !== undefined} fallback={<LoadingState />}>
        <Switch>
          <Match when={logs()?.length === 0}>
            <EmptyState />
          </Match>
          <Match when={logs()}>
            {(loaded) => <LogPanel logs={loaded()} />}
          </Match>
        </Switch>
      </Show>
    </LogsView>
  );
};

export default LogList;
