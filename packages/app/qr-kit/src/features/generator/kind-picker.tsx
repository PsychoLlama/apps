import { type Component } from 'solid-js';
import { Flex, Select, Text } from '@lib/ui';
import { CODE_KINDS, type CodeKind } from './forms';
import { KIND_LABELS } from '../viewer/details';

const id = 'code-kind';

const OPTIONS = CODE_KINDS.map((kind) => ({
  value: kind,
  label: KIND_LABELS[kind],
}));

interface KindPickerProps {
  /** The kind of code being made. */
  value: CodeKind;

  /** Called with the kind that was picked. */
  onChange: (kind: CodeKind) => void;
}

/** Picks the kind of code to generate, which decides the rest of the form. */
export const KindPicker: Component<KindPickerProps> = (props) => (
  <Flex as="div" direction="column" gap={1}>
    <Text as="label" for={id} size={2} weight="medium" selectable={false}>
      Type
    </Text>

    <Select
      testId={id}
      id={id}
      options={OPTIONS}
      value={props.value}
      onValueChange={(kind) => props.onChange(kind)}
    />
  </Flex>
);
