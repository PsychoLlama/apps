import { Show } from 'solid-js';
import type { Component } from 'solid-js';
import {
  Badge,
  Code,
  DataListItem,
  DataListLabel,
  DataListRoot,
  DataListValue,
  Flex,
  IconButton,
  Link,
  Text,
} from '@lib/ui';
import IconBack from 'virtual:icons/mdi/arrow-left';
import type { IconPackSummary } from '../catalog/icons';

const numberFormat = new Intl.NumberFormat();

interface PackInfoViewProps {
  pack: IconPackSummary | undefined;

  /** Return to the icon grid for the same pack — one step up the stack. */
  onShowIcons: () => void;
}

/**
 * Per-pack metadata in place of the icon grid. Reached via the info
 * button in `PackDetailView`'s header. Surfaces author + license
 * up front — discoverable at the moment the user is choosing a pack
 * rather than buried on a separate credits route.
 */
export const PackInfoView: Component<PackInfoViewProps> = (props) => {
  const license = () => props.pack?.license;
  const author = () => props.pack?.author;

  return (
    <>
      <Flex as="div" align="center" gap={2}>
        <IconButton
          testId="icon-grid-pack-info-back"
          size={1}
          variant="ghost"
          color="neutral"
          aria-label="Back to icons"
          onClick={props.onShowIcons}
        >
          <IconBack aria-hidden="true" />
        </IconButton>
        <Flex as="div" grow>
          <Text as="span" size={2} weight="medium" truncate selectable={false}>
            {props.pack?.name ?? 'Loading…'}
          </Text>
        </Flex>
      </Flex>

      <Show when={props.pack}>
        {(pack) => (
          <DataListRoot orientation="horizontal" size={1}>
            <DataListItem>
              <DataListLabel>ID</DataListLabel>
              <DataListValue>
                <Code>{pack().id}</Code>
              </DataListValue>
            </DataListItem>
            <DataListItem>
              <DataListLabel>Icons</DataListLabel>
              <DataListValue>{numberFormat.format(pack().total)}</DataListValue>
            </DataListItem>
            <Show when={author()}>
              {(value) => (
                <DataListItem>
                  <DataListLabel>Author</DataListLabel>
                  <DataListValue>
                    <Show when={value().url} fallback={value().name}>
                      {(url) => (
                        <Link
                          testId="icon-grid-pack-info-author"
                          href={url()}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {value().name}
                        </Link>
                      )}
                    </Show>
                  </DataListValue>
                </DataListItem>
              )}
            </Show>
            <Show when={license()}>
              {(value) => (
                <DataListItem>
                  <DataListLabel>License</DataListLabel>
                  <DataListValue>
                    <Show
                      when={value().url}
                      fallback={value().title ?? value().spdx ?? 'Unknown'}
                    >
                      {(url) => (
                        <Link
                          testId="icon-grid-pack-info-license"
                          href={url()}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {value().title ?? value().spdx ?? 'License'}
                        </Link>
                      )}
                    </Show>
                  </DataListValue>
                </DataListItem>
              )}
            </Show>
            <Show when={license()?.spdx}>
              {(spdx) => (
                <DataListItem>
                  <DataListLabel>SPDX</DataListLabel>
                  <DataListValue>
                    <Badge size={1} variant="soft" color="neutral">
                      {spdx()}
                    </Badge>
                  </DataListValue>
                </DataListItem>
              )}
            </Show>
          </DataListRoot>
        )}
      </Show>
    </>
  );
};
