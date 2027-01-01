import { gather } from '@lib/effects';
import { $previewPurpose } from '../editor/canvas/preview-purpose';
import { $editor, $loading, $rail } from '../editor/editor';
import { $exportPanel } from '../export/export';
import {
  $fileError,
  $openFile,
  $resetClosesFile,
} from '../local-file/local-file';
import { $packCache, $picker } from '../picker/picker';

/**
 * Every store the editor screen owns, held as one. Hold it for the
 * screen's lifetime: the rail swaps panels in and out, and their state
 * (the picker's bodies, the export choices) has to outlive the swap.
 */
export const $editorLifetime = gather([
  $editor,
  $loading,
  $rail,
  $previewPurpose,
  $picker,
  $packCache,
  $exportPanel,
  $openFile,
  $fileError,
  $resetClosesFile,
]);
