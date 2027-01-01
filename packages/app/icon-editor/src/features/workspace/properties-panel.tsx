import type { Component } from 'solid-js';
import { Button, Flex, ScrollArea, Separator } from '@lib/ui';
import IconReset from 'virtual:icons/mdi/restart';
import IconShuffle from 'virtual:icons/mdi/shuffle-variant';
import { Field } from '../../layout/field';
import type { IconPackSummary } from '../catalog/icons';
import { PackCard } from '../catalog/pack-card';
import type { PaletteName } from '../editor/canvas/palette';
import type { IconEditorShape, IconEditorState } from '../editor/editor';
import { PreviewPicker } from '../editor/canvas/preview-picker';
import { PaddingSlider } from '../editor/style/padding-slider';
import { PalettePicker } from '../editor/style/palette-picker';
import { ShapeSelector } from '../editor/style/shape-selector';
import { ExportActions } from '../export/export-actions';
import { LocalFilePanel } from '../local-file/local-file-panel';
import { IconChooser } from './icon-chooser';
import { InlineField } from './inline-field';
import * as css from './properties-panel.css';

interface PropertiesPanelProps {
  /** Reactive icon-under-construction. */
  state: IconEditorState;

  /** Currently selected pack — rendered as a pack card. */
  activePack: IconPackSummary | undefined;

  /** Apply a palette pick. */
  onPalette: (name: PaletteName) => void;

  /** Apply a shape pick. */
  onShape: (shape: IconEditorShape) => void;

  /** Apply a padding change. */
  onPadding: (value: number) => void;

  /** Open the pack list to choose a different pack. */
  onChoosePack: () => void;

  /** Open the active pack's grid to choose an icon. */
  onChooseIcon: () => void;

  /** Roll a random icon within the active pack. */
  onRandomize: () => void;

  /** Clear the icon + style and return to the default pack. */
  onReset: () => void;
}

/**
 * The always-on editing inspector — the selected icon and pack, style
 * controls, and export, stacked into one scrolling column. The icon
 * thumbnail and the pack card each swap the whole rail to the relevant
 * picker surface (handled by the parent), so this panel never owns it.
 */
export const PropertiesPanel: Component<PropertiesPanelProps> = (props) => {
  return (
    <ScrollArea type="hover" scrollbars="vertical" class={css.scroller}>
      <Flex as="div" direction="column" gap={4} class={css.panel}>
        <Flex
          as="section"
          direction="column"
          gap={3}
          class={css.section}
          aria-label="Icon"
        >
          <IconChooser icon={props.state.icon} onClick={props.onChooseIcon} />
          {/* Rendered unconditionally — the card skeletons itself until
              the pack index lands, so the actions below it don't jump. */}
          <PackCard
            pack={props.activePack}
            testId="icon-editor-choose-pack"
            aria-label={
              props.activePack && `Change pack: ${props.activePack.name}`
            }
            onClick={props.onChoosePack}
          />
          <Flex as="div" gap={3}>
            <Button
              class={css.actionButton}
              testId="randomize"
              variant="outline"
              color="neutral"
              onClick={props.onRandomize}
            >
              <IconShuffle aria-hidden="true" /> Random
            </Button>
            <Button
              class={css.actionButton}
              testId="reset"
              variant="outline"
              color="neutral"
              onClick={props.onReset}
            >
              <IconReset aria-hidden="true" /> Reset
            </Button>
          </Flex>
        </Flex>

        <Separator decorative size={4} />

        <Flex
          as="section"
          direction="column"
          gap={3}
          class={css.section}
          aria-label="Style"
        >
          <Field label="Palette">
            <PalettePicker
              value={props.state.palette}
              onChange={props.onPalette}
            />
          </Field>
          <InlineField label="Shape">
            <ShapeSelector value={props.state.shape} onChange={props.onShape} />
          </InlineField>
          <InlineField label="Padding">
            <PaddingSlider
              value={props.state.padding}
              onInput={props.onPadding}
            />
          </InlineField>
          <Field label="Preview">
            <PreviewPicker shape={props.state.shape} />
          </Field>
        </Flex>

        <Separator decorative size={4} />

        <Flex
          as="section"
          direction="column"
          gap={3}
          class={css.section}
          aria-label="Export"
        >
          <ExportActions state={props.state} />
          <LocalFilePanel state={props.state} />
        </Flex>
      </Flex>
    </ScrollArea>
  );
};
