import { gather, seq, task, type ValueOf } from '@lib/effects';
import { createLogger } from '@lib/observability';
import { defineCell, defineCommand, defineExtension } from '@lib/state';
import { toError } from '@lib/to-error';
import { parseSvgFile } from '../editor/canvas/parse-svg';
import { renderSvgFile } from '../editor/canvas/svg';
import {
  $editorReset,
  $iconLoaded,
  type IconEditorState,
} from '../editor/editor';
import { $lookupIcon } from '../editor/resolve-icon';
import { canOpenFiles, pickSvgFile, writeFile } from './file-access';

const logger = createLogger(import.meta.INSTRUMENTATION_SCOPE);

/** A file on disk that the editor saves back to. */
export interface OpenFile {
  /** The browser's handle to the file. */
  handle: FileSystemFileHandle;

  /** The file's contents when last read or written. */
  contents: string;
}

/** Whether this browser can edit files on disk. Client only. */
export const $canOpenFiles = task(canOpenFiles);

/** The file being edited, if any. */
export const $openFile = defineCell<OpenFile | undefined>(() => undefined);

/** Why the last open or save failed, worded for the user. */
export const $fileError = defineCell<string | undefined>(() => undefined);

/** A file was read and its icon is in the editor. */
export const $fileOpened = defineCommand(
  [$openFile, $fileError],
  ([, setFile], [, setError]) =>
    (file: OpenFile) => {
      setFile(file);
      setError(undefined);
    },
);

/** New contents were written to a file, which may have since closed. */
export const $fileSaved = defineCommand(
  [$openFile, $fileError],
  ([file, setFile], [, setError]) =>
    (saved: OpenFile) => {
      if (file()?.handle !== saved.handle) return;

      setFile(saved);
      setError(undefined);
    },
);

/** The user stopped editing the file. The icon stays in the editor. */
export const $fileClosed = defineCommand(
  [$openFile, $fileError],
  ([, setFile], [, setError]) =>
    () => {
      setFile(undefined);
      setError(undefined);
    },
);

/** An open or save failed. Any file already open stays open. */
export const $fileFailed = defineCommand(
  [$fileError],
  ([, setError]) =>
    (message: string) => {
      setError(message);
    },
);

/** A reset starts a new icon, which shouldn't save over the open file. */
export const $resetClosesFile = defineExtension(
  $editorReset,
  [$openFile, $fileError],
  ([, setFile], [, setError]) =>
    () => {
      setFile(undefined);
      setError(undefined);
    },
);

/** Whether saving would change the file. */
export const hasUnsavedChanges = (
  file: OpenFile,
  state: IconEditorState,
): boolean => renderSvgFile(state) !== file.contents;

const openInputs = gather([$lookupIcon, $iconLoaded, $fileOpened, $fileFailed]);

/**
 * Ask for an exported SVG and load it into the editor. The file attaches
 * only once its icon is found, so a failed open can't lead to saving
 * some other icon over it.
 */
export const $pickFile = seq([
  openInputs,
  task(
    ([lookupIcon, iconLoaded, fileOpened, fileFailed]: ValueOf<
      typeof openInputs
    >) =>
      async (): Promise<void> => {
        try {
          const handle = await pickSvgFile();
          if (!handle) return;

          const contents = await (await handle.getFile()).text();
          const parsed = parseSvgFile(contents);
          if (!parsed) {
            fileFailed(`${handle.name} wasn’t exported from this editor.`);
            return;
          }

          const icon = await lookupIcon(parsed.icon);
          if (!icon) {
            const { pack, name } = parsed.icon;
            fileFailed(`${pack}:${name} is no longer in the catalog.`);
            return;
          }

          iconLoaded(parsed.style, icon);
          fileOpened({ handle, contents });
        } catch (error) {
          logger.warn('Failed to open a file.', { error: toError(error) });
          fileFailed('Couldn’t open the file.');
        }
      },
  ),
]);

const saveInputs = gather([$fileSaved, $fileFailed]);

/** Write the icon to a file. Does nothing without an icon. */
export const $saveFile = seq([
  saveInputs,
  task(
    ([fileSaved, fileFailed]: ValueOf<typeof saveInputs>) =>
      async (file: OpenFile, state: IconEditorState): Promise<void> => {
        if (!state.icon) return;

        const contents = renderSvgFile(state);

        try {
          await writeFile(file.handle, contents);
          fileSaved({ handle: file.handle, contents });
        } catch (error) {
          logger.warn('Failed to save a file.', { error: toError(error) });
          fileFailed(`Couldn’t save ${file.handle.name}.`);
        }
      },
  ),
]);
