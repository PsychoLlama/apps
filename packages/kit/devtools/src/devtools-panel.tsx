import { Flex } from '@lib/ui';
import { LogFilterSettings } from './log-filter/log-filter-settings';
import { LogStorageSettings } from './log-storage/log-storage-settings';

/** The tools inside the devtools window. Loaded the first time it opens. */
export const DevtoolsPanel = () => (
  <Flex as="div" direction="column" gap={5}>
    <LogFilterSettings />
    <LogStorageSettings />
  </Flex>
);
