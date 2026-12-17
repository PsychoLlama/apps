import type { Item } from '@crate/beam';
import { onCleanup, Show } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import {
  ContextMenu,
  ContextMenuItem,
  ContextMenuSeparator,
  Flex,
  IconButton,
  Link,
  Text,
  Tooltip,
} from '@lib/ui';
import IconCopied from 'virtual:icons/mdi/check';
import IconCopy from 'virtual:icons/mdi/content-copy';
import IconDownload from 'virtual:icons/mdi/download';
import IconDelete from 'virtual:icons/mdi/trash-can-outline';
import { $deleteItem } from '../feed';
import { $saveFile } from '../files/file';
import { FeedFile } from '../files/feed-file';
import { linkOf } from './link';
import { FeedWelcome } from './feed-welcome';
import { $itemMenu, $itemMenuToggled } from './item-menu';
import { $copied, $copyMarked, COPIED_FOR } from './copied';
import * as styles from './feed-item.css';

/**
 * One thing shared to a group: what it is, and what to do with it. Who
 * shared it and when is said once, above the sitting it's part of.
 *
 * Taking it, by copying a note or saving a file, is why it was shared.
 * Deleting removes it for every device in the group. Both are in the
 * menu a right click or a long press on the row opens, and where there's
 * a pointer, also as buttons beside the row, where they can be found.
 * The copy button turns to a check for a moment once the copy has landed.
 *
 * The body is text from another device and is only ever rendered as text.
 * It becomes a link when the whole of it is a web address, and opens in a
 * new tab without handing the page a way back.
 *
 * An item the app wrote for itself gets neither the buttons nor the
 * menu. It carries its own way out, and a right click on it is left to
 * the browser.
 */
export const FeedItem = (props: {
  /** The group the item belongs to. */
  groupId: string;

  /** The item itself. */
  item: Item;
}) => {
  const itemMenu = useValue($itemMenu);
  const [toggleMenu] = useAction($itemMenuToggled);
  const [deleteItem] = useAction($deleteItem);
  const [saveFile, saving] = useAction($saveFile);

  const copiedItem = useValue($copied);
  const [markCopied] = useAction($copyMarked);

  /** Whether this item was copied a moment ago, and is still saying so. */
  const copied = () => copiedItem() === props.item.id;

  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(copiedTimer));

  // Said only once the clipboard has it: a browser can refuse the write,
  // and a check mark over nothing copied is worse than no mark.
  const copy = () => {
    const id = props.item.id;

    void navigator.clipboard.writeText(props.item.body).then(() => {
      markCopied(id, true);

      clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => markCopied(id, false), COPIED_FOR);
    });
  };
  const remove = () => deleteItem(props.groupId, props.item.id);

  /** Whether the item is words, which can be copied. */
  const copyable = () => !props.item.file;

  /** The item's file, once all of it is here: there's nothing to save before. */
  const held = () => {
    const file = props.item.file;
    return file && file.held >= file.size ? file : undefined;
  };

  const save = () => {
    const file = held();
    if (file) saveFile(props.groupId, props.item.id, file);
  };

  return (
    <ContextMenu
      testId="feed-item-menu"
      display="block"
      areaClass={styles.area}
      disabled={props.item.system !== undefined}
      open={itemMenu() === props.item.id}
      onOpenChange={(open) => toggleMenu(props.item.id, open)}
      content={
        <>
          <Show when={copyable()}>
            <ContextMenuItem testId="feed-item-menu-copy" onSelect={copy}>
              Copy
            </ContextMenuItem>
          </Show>

          <Show when={props.item.file}>
            <ContextMenuItem
              testId="feed-item-menu-save"
              disabled={!held() || saving()}
              onSelect={save}
            >
              Download
            </ContextMenuItem>
          </Show>

          <ContextMenuSeparator />

          <ContextMenuItem
            testId="feed-item-menu-delete"
            color="danger"
            onSelect={remove}
          >
            Delete
          </ContextMenuItem>
        </>
      }
    >
      <Flex
        as="article"
        align="start"
        gap={3}
        testId="feed-item"
        class={styles.item}
      >
        <Flex as="div" align="start" gap={3} class={styles.content}>
          <Show
            when={!props.item.system}
            fallback={
              <FeedWelcome groupId={props.groupId} itemId={props.item.id} />
            }
          >
            <Show
              when={props.item.file}
              fallback={
                <Show
                  when={linkOf(props.item.body)}
                  fallback={
                    <Text as="p" selectable class={styles.body}>
                      {props.item.body}
                    </Text>
                  }
                >
                  {(href) => (
                    <Text as="p" selectable class={styles.body}>
                      {/* A link keeps the browser's own menu: opening it
                        somewhere else, or copying its address, are things
                        only that menu can do. */}
                      <Link
                        testId="feed-item-link"
                        href={href()}
                        target="_blank"
                        rel="noreferrer"
                        selectable
                        onContextMenu={(event) => event.stopPropagation()}
                        onPointerDown={(event) => event.stopPropagation()}
                      >
                        {props.item.body}
                      </Link>
                    </Text>
                  )}
                </Show>
              }
            >
              {(file) => (
                <FeedFile
                  groupId={props.groupId}
                  itemId={props.item.id}
                  file={file()}
                />
              )}
            </Show>
          </Show>
        </Flex>

        {/* An item of the app's own has its way out on its face, and
            nothing else to offer. */}
        <Show when={!props.item.system}>
          {/* A ghost button pulls itself outward by its own padding, to line
            its icon up with the text around it. In a bar that runs the
            buttons into each other, so each is given that margin back. */}
          <Text as="span" selectable={false} class={styles.actions}>
            <Show when={copyable()}>
              <Tooltip
                testId="feed-item-copy-tooltip"
                display="inline"
                content={copied() ? 'Copied' : 'Copy'}
              >
                {(trigger) => (
                  <IconButton
                    {...trigger}
                    testId="feed-item-copy"
                    aria-label={copied() ? 'Copied' : 'Copy'}
                    variant="ghost"
                    color={copied() ? 'success' : 'neutral'}
                    size={1}
                    m={1}
                    onClick={copy}
                  >
                    <Show
                      when={copied()}
                      fallback={
                        <IconCopy width="18" height="18" aria-hidden="true" />
                      }
                    >
                      <IconCopied width="18" height="18" aria-hidden="true" />
                    </Show>
                  </IconButton>
                )}
              </Tooltip>
            </Show>

            <Show when={held()}>
              <Tooltip
                testId="feed-item-save-tooltip"
                display="inline"
                content="Download"
              >
                {(trigger) => (
                  <IconButton
                    {...trigger}
                    testId="feed-item-save"
                    aria-label="Download"
                    variant="ghost"
                    color="neutral"
                    size={1}
                    m={1}
                    disabled={saving()}
                    onClick={save}
                  >
                    <IconDownload width="18" height="18" aria-hidden="true" />
                  </IconButton>
                )}
              </Tooltip>
            </Show>

            <Tooltip
              testId="feed-item-delete-tooltip"
              display="inline"
              content="Delete"
            >
              {(trigger) => (
                <IconButton
                  {...trigger}
                  testId="feed-item-delete"
                  aria-label="Delete"
                  variant="ghost"
                  color="danger"
                  size={1}
                  m={1}
                  onClick={remove}
                >
                  <IconDelete width="18" height="18" aria-hidden="true" />
                </IconButton>
              )}
            </Tooltip>
          </Text>
        </Show>
      </Flex>
    </ContextMenu>
  );
};
