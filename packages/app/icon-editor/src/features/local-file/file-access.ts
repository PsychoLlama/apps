/**
 * The File System Access API's file picker. Only Chromium ships it, and
 * TypeScript's DOM types leave it out.
 */

interface OpenFilePickerOptions {
  types?: Array<{ description?: string; accept: Record<string, string[]> }>;
}

declare global {
  interface Window {
    /** Absent outside Chromium. */
    showOpenFilePicker?: (
      options?: OpenFilePickerOptions,
    ) => Promise<FileSystemFileHandle[]>;
  }
}

/** Whether this browser can open a file for writing back to disk. */
export const canOpenFiles = (): boolean =>
  typeof window.showOpenFilePicker === 'function';

/** Ask for an SVG file. Returns `undefined` if the user cancels. */
export const pickSvgFile = async (): Promise<
  FileSystemFileHandle | undefined
> => {
  try {
    const handles = await window.showOpenFilePicker?.({
      types: [
        { description: 'SVG image', accept: { 'image/svg+xml': ['.svg'] } },
      ],
    });

    return handles?.[0];
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return undefined;
    }

    throw error;
  }
};

/** Replace a file's contents. The browser may ask for permission first. */
export const writeFile = async (
  handle: FileSystemFileHandle,
  contents: string,
): Promise<void> => {
  const stream = await handle.createWritable();
  await stream.write(contents);
  await stream.close();
};
