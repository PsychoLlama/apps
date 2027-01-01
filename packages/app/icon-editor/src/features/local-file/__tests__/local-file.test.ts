import { flush } from 'solid-js';
import { createTestController } from '@lib/effects/testing';
import { renderSvgFile } from '../../editor/canvas/svg';
import {
  $editor,
  $editorReset,
  $paletteChanged,
  type IconEditorState,
} from '../../editor/editor';
import { homeEntry, serveAssets } from '../../picker/__tests__/assets';
import {
  $fileClosed,
  $fileError,
  $openFile,
  $pickFile,
  $resetClosesFile,
  $saveFile,
  hasUnsavedChanges,
} from '../local-file';

const exported: IconEditorState = {
  icon: {
    pack: 'mdi',
    name: 'home',
    body: homeEntry.body,
    width: 24,
    height: 24,
  },
  palette: 'red',
  shape: 'circle',
  padding: 20,
};

/** A file on a fake disk. */
const createFile = (contents: string) => {
  const disk = { contents };
  const handle = {
    name: 'icon.svg',
    getFile: async () => ({ text: async () => disk.contents }),
    createWritable: vi.fn(async () => ({
      write: async (next: string) => {
        disk.contents = next;
      },
      close: async () => {},
    })),
  };

  return {
    disk,
    handle: handle as unknown as FileSystemFileHandle & typeof handle,
  };
};

/** Answer the file picker for the rest of the test. */
const servePicker = (pick: () => Promise<FileSystemFileHandle[]>) => {
  vi.stubGlobal('showOpenFilePicker', pick);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
};

const setup = async (effects: ReturnType<typeof createTestController>) => {
  serveAssets();

  return {
    editor: effects.use($editor),
    file: effects.use($openFile),
    error: effects.use($fileError),
    pickFile: await effects.use($pickFile),
    saveFile: effects.use($saveFile),
  };
};

describe('$pickFile', () => {
  it('loads the icon and its style, and attaches the file', async () => {
    await using effects = createTestController();
    const { editor, file, error, pickFile } = await setup(effects);
    const { handle } = createFile(renderSvgFile(exported));
    servePicker(async () => [handle]);

    await pickFile();

    flush();
    expect(editor).toMatchObject(exported);
    expect(file()?.handle).toBe(handle);
    expect(hasUnsavedChanges(file()!, editor)).toBe(false);
    expect(error()).toBeUndefined();
  });

  it('does nothing when the user cancels', async () => {
    await using effects = createTestController();
    const { file, error, pickFile } = await setup(effects);
    servePicker(async () => {
      throw new DOMException('Cancelled', 'AbortError');
    });

    await pickFile();

    flush();
    expect(file()).toBeUndefined();
    expect(error()).toBeUndefined();
  });

  it.each([
    ['a foreign SVG', '<svg xmlns="http://www.w3.org/2000/svg"/>'],
    [
      'an icon missing from the catalog',
      renderSvgFile({
        ...exported,
        icon: { ...exported.icon!, name: 'gone' },
      }),
    ],
  ])('reports %s without attaching it', async (_label, contents) => {
    await using effects = createTestController();
    const { editor, file, error, pickFile } = await setup(effects);
    servePicker(async () => [createFile(contents).handle]);

    await pickFile();

    flush();
    expect(file()).toBeUndefined();
    expect(editor.icon).toBeUndefined();
    expect(editor.palette).toBe('blue');
    expect(error()).toBeDefined();
  });
});

describe('$saveFile', () => {
  it('writes the edited icon back', async () => {
    await using effects = createTestController();
    const { editor, file, pickFile, saveFile } = await setup(effects);
    const paletteChanged = effects.use($paletteChanged);
    const { disk, handle } = createFile(renderSvgFile(exported));
    servePicker(async () => [handle]);
    await pickFile();
    paletteChanged('green');
    flush();
    expect(hasUnsavedChanges(file()!, editor)).toBe(true);

    await saveFile(file()!, editor);

    flush();
    expect(disk.contents).toBe(
      renderSvgFile({ ...exported, palette: 'green' }),
    );
    expect(hasUnsavedChanges(file()!, editor)).toBe(false);
  });

  it('keeps the file open when the write is denied', async () => {
    await using effects = createTestController();
    const { editor, file, error, pickFile, saveFile } = await setup(effects);
    const { handle } = createFile(renderSvgFile(exported));
    handle.createWritable.mockRejectedValue(
      new DOMException('Denied', 'NotAllowedError'),
    );
    servePicker(async () => [handle]);
    await pickFile();
    flush();

    await saveFile(file()!, editor);

    flush();
    expect(file()?.handle).toBe(handle);
    expect(error()).toContain('icon.svg');
  });

  it('does not reopen a file closed mid-save', async () => {
    await using effects = createTestController();
    const { editor, file, pickFile, saveFile } = await setup(effects);
    const fileClosed = effects.use($fileClosed);
    servePicker(async () => [createFile(renderSvgFile(exported)).handle]);
    await pickFile();
    flush();

    const saving = saveFile(file()!, editor);
    fileClosed();
    flush();
    await saving;

    flush();
    expect(file()).toBeUndefined();
  });
});

describe('$resetClosesFile', () => {
  it('detaches the file when the editor resets', async () => {
    await using effects = createTestController();
    const { file, pickFile } = await setup(effects);
    effects.use($resetClosesFile);
    const editorReset = effects.use($editorReset);
    servePicker(async () => [createFile(renderSvgFile(exported)).handle]);
    await pickFile();
    flush();

    editorReset();

    flush();
    expect(file()).toBeUndefined();
  });
});
