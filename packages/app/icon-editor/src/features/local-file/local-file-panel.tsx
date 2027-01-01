import { Show } from 'solid-js';
import type { Component } from 'solid-js';
import { useAction, useClientValue, useValue } from '@lib/effects/solid';
import { Button, Callout, Flex, Text } from '@lib/ui';
import type { IconEditorState } from '../editor/editor';
import {
  $canOpenFiles,
  $fileClosed,
  $fileError,
  $openFile,
  $pickFile,
  $saveFile,
  hasUnsavedChanges,
} from './local-file';
import * as css from './local-file-panel.css';

interface LocalFilePanelProps {
  /** Reactive icon state, written to the file on save. */
  state: IconEditorState;
}

/**
 * Edit an exported SVG in place: open it from disk, then save over it.
 * Renders nothing in browsers that can't write to files.
 */
export const LocalFilePanel: Component<LocalFilePanelProps> = (props) => {
  const supported = useClientValue($canOpenFiles, false);
  const file = useValue($openFile);
  const error = useValue($fileError);
  const [pickFile, picking] = useAction($pickFile);
  const [saveFile, saving] = useAction($saveFile);
  const [closeFile] = useAction($fileClosed);

  return (
    <Show when={supported()}>
      <Show
        when={file()}
        fallback={
          <Button
            testId="open-file"
            variant="outline"
            color="neutral"
            disabled={picking()}
            onClick={() => pickFile()}
          >
            Open SVG file
          </Button>
        }
      >
        {(open) => (
          <Flex as="div" direction="column" gap={2}>
            <Text as="p" size={2} truncate selectable testId="open-file-name">
              Editing {open().handle.name}
            </Text>
            <Flex as="div" gap={3}>
              <Button
                testId="save-file"
                class={css.action}
                disabled={
                  saving() ||
                  !props.state.icon ||
                  !hasUnsavedChanges(open(), props.state)
                }
                onClick={() => saveFile(open(), props.state)}
              >
                Save
              </Button>
              <Button
                testId="close-file"
                class={css.action}
                variant="outline"
                color="neutral"
                onClick={() => closeFile()}
              >
                Close file
              </Button>
            </Flex>
          </Flex>
        )}
      </Show>

      <Show when={error()}>
        {(message) => (
          <Callout testId="file-error" size={1} color="danger" role="alert">
            <Text as="p" size={2} selectable>
              {message()}
            </Text>
          </Callout>
        )}
      </Show>
    </Show>
  );
};
