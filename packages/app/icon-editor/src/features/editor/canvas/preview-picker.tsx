import { Show } from 'solid-js';
import { useAction, useValue } from '@lib/effects/solid';
import {
  Flex,
  SegmentedControlItem,
  SegmentedControlRoot,
  Text,
} from '@lib/ui';
import type { Component } from 'solid-js';
import type { IconEditorShape } from '../editor';
import {
  $previewPurpose,
  $previewPurposeChanged,
  type PreviewPurpose,
} from './preview-purpose';

interface PreviewPickerProps {
  /** The icon's shape, checked for whether it suits a mask. */
  shape: IconEditorShape;
}

/** Switches the preview between the icon as-is and as a maskable icon. */
export const PreviewPicker: Component<PreviewPickerProps> = (props) => {
  const purpose = useValue($previewPurpose);
  const [changePurpose] = useAction($previewPurposeChanged);

  return (
    <Flex as="div" direction="column" gap={2} grow>
      <SegmentedControlRoot
        testId="preview-purpose"
        name="preview-purpose"
        aria-label="Preview"
        value={purpose()}
        onValueChange={(value) => changePurpose(value as PreviewPurpose)}
      >
        <SegmentedControlItem testId="preview-purpose-any" value="any">
          Normal
        </SegmentedControlItem>
        <SegmentedControlItem
          testId="preview-purpose-maskable"
          value="maskable"
        >
          Maskable
        </SegmentedControlItem>
      </SegmentedControlRoot>

      <Show when={purpose() === 'maskable'}>
        <Text as="p" size={1} color="lowContrast" selectable={false}>
          {props.shape === 'square'
            ? 'Anything outside the dashed circle may be cropped.'
            : 'Use the square shape. Other shapes can leave gaps at the corners.'}
        </Text>
      </Show>
    </Flex>
  );
};
