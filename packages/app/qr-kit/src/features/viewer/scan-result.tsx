import { type Component, For, Match, Show, Switch } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { Payload } from '@crate/qr-code';
import {
  DataListItem,
  DataListLabel,
  DataListRoot,
  DataListValue,
  Flex,
  Heading,
  Link,
} from '@lib/ui';
import {
  detailsFor,
  KIND_LABELS,
  type DateTimeDetail,
  type Detail,
} from './details';
import type { QrGrid } from '../../decoder-worker/rpc';
import { internalPath, linkFor } from './links';
import { QrImage } from './qr-image/qr-image';

const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

// All-day events carry a UTC-midnight epoch; format in UTC so a viewer
// behind UTC doesn't see the date slip into the previous day.
const allDayFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeZone: 'UTC',
});

/** Render a timestamp row in the viewer's locale via `Intl`. */
const formatTimestamp = (detail: DateTimeDetail): string =>
  (detail.allDay ? allDayFormat : dateTimeFormat).format(detail.epochMillis);

interface ScanResultProps {
  /** The raw payload decoded from the recognized code. */
  text: string;

  /** What the code carries. Its kind titles the result. */
  payload: Payload;

  /** The code as a QR code to scan off the screen, when it has one. */
  code: QrGrid | null;

  /** What to do next, under the details. */
  action: JSX.Element;
}

/**
 * Recognized-code surface. The kind titles the screen, over the code
 * itself; the parsed fields follow as a description list, with each URL/email/phone value linked.
 * Opaque text (no parsed fields) shows the raw payload as its lone row.
 */
export const ScanResult: Component<ScanResultProps> = (props) => {
  const rows = (): Detail[] => {
    const details = detailsFor(props.payload);
    return details.length > 0
      ? details
      : [{ type: 'text', label: 'Content', value: props.text }];
  };

  return (
    <Flex as="div" direction="column" gap={5}>
      <Heading as="h1" size={6} weight="medium" selectable={false}>
        {KIND_LABELS[props.payload.kind]}
      </Heading>

      <Show when={props.code}>{(code) => <QrImage code={code()} />}</Show>

      <DataListRoot orientation="vertical" size={2}>
        <For each={rows()}>
          {(detail) => (
            <DataListItem>
              <DataListLabel>{detail.label}</DataListLabel>
              <DataListValue>
                <Switch>
                  <Match when={detail.type === 'dateTime' && detail}>
                    {(when) => formatTimestamp(when())}
                  </Match>
                  <Match when={detail.type !== 'dateTime' && detail}>
                    {(row) => (
                      <Show
                        when={linkFor(row().type, row().value)}
                        fallback={row().value}
                      >
                        {(link) => (
                          <Show
                            when={internalPath(link().href)}
                            fallback={
                              <Link
                                native
                                href={link().href}
                                target={link().newTab ? '_blank' : undefined}
                                rel={
                                  link().newTab
                                    ? 'noopener noreferrer'
                                    : undefined
                                }
                                testId="scan-link"
                              >
                                {row().value}
                              </Link>
                            }
                          >
                            {/* A link back into our own origin routes
                                in-app: a router `<A>` (no `native`, no new
                                tab) so the tap stays a client-side
                                navigation instead of a full reload. */}
                            {(path) => (
                              <Link href={path()} testId="scan-link">
                                {row().value}
                              </Link>
                            )}
                          </Show>
                        )}
                      </Show>
                    )}
                  </Match>
                </Switch>
              </DataListValue>
            </DataListItem>
          )}
        </For>
      </DataListRoot>

      {props.action}
    </Flex>
  );
};
