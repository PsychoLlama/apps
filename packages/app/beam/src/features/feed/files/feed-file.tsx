import type { SharedFile } from '@crate/beam';
import { createEffect, Show } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import { Flex, IconButton, Progress, Text } from '@lib/ui';
import IconDownload from 'virtual:icons/mdi/download';
import IconFile from 'virtual:icons/mdi/file-outline';
import {
  $openFile,
  $saveFile,
  formatBytes,
  isPreviewable,
  openableType,
} from './file';
import { $forgetPreview, $previewFile, $previews } from './previews';
import * as styles from './feed-file.css';

/**
 * A shared file, as a tile of one size: a preview, and under it the
 * file's name and size with a way to save it.
 *
 * While it's arriving the preview is how much has. Once it's all here a
 * picture is shown, anything else says what type it is, and the save
 * button appears: there's nothing to save before then.
 *
 * The preview is then a button. It opens the file in a tab of its own if
 * it's a kind that's safe to show from this app, and saves it otherwise.
 *
 * The name and type are another device's words and are only ever
 * rendered as text.
 */
export const FeedFile = (props: {
  /** The group the file was shared to. */
  groupId: string;

  /** The item that carries it. */
  itemId: string;

  /** The file. */
  file: SharedFile;
}) => {
  const previews = useValue($previews);
  const [previewFile] = useAction($previewFile);
  const [forgetPreview] = useAction($forgetPreview);
  const [saveFile, saving] = useAction($saveFile);
  const [openFile, opening] = useAction($openFile);

  const here = () => props.file.held >= props.file.size;
  const name = () => props.file.name || 'Unnamed file';

  const open = () => {
    if (!opening()) openFile(props.groupId, props.itemId, props.file);
  };

  /** What pressing the preview does, said for whoever can't see it. */
  const pressLabel = () =>
    `${openableType(props.file) === null ? 'Download' : 'Open'} ${name()}`;

  // Read the picture back when the last of it lands, and give it up when
  // the tile goes.
  createEffect(
    () =>
      here() && isPreviewable(props.file)
        ? { groupId: props.groupId, itemId: props.itemId, file: props.file }
        : undefined,
    (shown) => {
      if (!shown) return;

      previewFile(shown.groupId, shown.itemId, shown.file);

      return () => forgetPreview(shown.itemId);
    },
  );

  return (
    <Flex as="figure" direction="column" class={styles.tile} testId="feed-file">
      <Show
        when={here()}
        fallback={
          // Arriving from whichever of the group's devices have it.
          // Nothing promises any of them is reachable, so this can sit
          // still.
          <Flex
            as="div"
            direction="column"
            class={`${styles.preview} ${styles.stated}`}
            testId="feed-file-fetching"
          >
            <Progress
              size={1}
              value={props.file.held}
              max={props.file.size}
              aria-label="Fetching"
            />
            <Text as="span" size={1} color="lowContrast" selectable={false}>
              {formatBytes(props.file.held)} of {formatBytes(props.file.size)}
            </Text>
          </Flex>
        }
      >
        {/* Not a `<button>`: the preview is a block of its own shape,
            and a button's metrics would have to be undone one by one. */}
        <Flex
          as="div"
          direction="column"
          role="button"
          tabindex={0}
          class={styles.open}
          aria-label={pressLabel()}
          aria-disabled={opening() ? 'true' : 'false'}
          title={pressLabel()}
          testId="feed-file-open"
          onClick={open}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            event.preventDefault();
            open();
          }}
        >
          <Show
            when={previews()[props.itemId]}
            fallback={
              <Flex
                as="div"
                direction="column"
                class={`${styles.preview} ${styles.stated}`}
              >
                <IconFile aria-hidden="true" />
                <Text
                  as="span"
                  size={1}
                  color="lowContrast"
                  selectable={false}
                  testId="feed-file-type"
                >
                  {props.file.type || 'Unknown type'}
                </Text>
              </Flex>
            }
          >
            {(url) => (
              <Flex as="div" class={styles.preview}>
                <img
                  class={styles.image}
                  src={url()}
                  alt=""
                  data-testid="feed-file-image"
                />
              </Flex>
            )}
          </Show>
        </Flex>
      </Show>

      <Flex as="figcaption" class={styles.caption}>
        <Text as="span" selectable={false} class={styles.label}>
          <Text as="span" size={2} truncate selectable testId="feed-file-name">
            {name()}
          </Text>
          <Text
            as="span"
            size={1}
            color="lowContrast"
            selectable={false}
            testId="feed-file-size"
          >
            {formatBytes(props.file.size)}
          </Text>
        </Text>

        <Show when={here()}>
          <IconButton
            testId="feed-file-save"
            aria-label="Download"
            variant="ghost"
            color="neutral"
            disabled={saving()}
            onClick={() => saveFile(props.groupId, props.itemId, props.file)}
          >
            <IconDownload aria-hidden="true" />
          </IconButton>
        </Show>
      </Flex>
    </Flex>
  );
};
