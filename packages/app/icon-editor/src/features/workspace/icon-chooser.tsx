/* eslint-disable solid/no-innerhtml -- the glyph body comes from a
 * resolved iconify entry already held in state; no untrusted input
 * ever reaches innerHTML. */

import { Show } from 'solid-js';
import type { Component } from 'solid-js';
import { Badge, Flex, Text } from '@lib/ui';
import IconPlaceholder from 'virtual:icons/mdi/image-outline';
import type { IconRef } from '../catalog/icons';
import * as css from './icon-chooser.css';

interface IconChooserProps {
  /** The selected icon, or `undefined` before one is chosen. */
  icon: IconRef | undefined;

  /** Open the active pack's grid. */
  onClick: () => void;
}

/**
 * Selected-icon row — the glyph thumbnail is itself the button that
 * opens the active pack's grid, with the icon id alongside as a neutral
 * badge. Empty state swaps in a dashed placeholder and a prompt.
 */
export const IconChooser: Component<IconChooserProps> = (props) => (
  <Flex as="div" align="start" gap={3}>
    <Show
      when={props.icon}
      fallback={
        <>
          {/* The thumbnail is the click target; no @lib/ui analogue
              for a framed glyph button. */}
          {/* eslint-disable-next-line custom/require-ui-primitives */}
          <button
            type="button"
            class={[css.thumbButton, css.thumbButtonEmpty]}
            aria-label="Choose an icon"
            onClick={props.onClick}
          >
            <IconPlaceholder class={css.thumbIcon} aria-hidden="true" />
          </button>
          <Flex as="div" grow class={css.idSlot}>
            <Text as="span" size={2} color="lowContrast" selectable={false}>
              Choose an icon
            </Text>
          </Flex>
        </>
      }
    >
      {(icon) => (
        <>
          {/* eslint-disable-next-line custom/require-ui-primitives */}
          <button
            type="button"
            class={css.thumbButton}
            aria-label={`Change icon: ${icon().name}`}
            onClick={props.onClick}
          >
            <svg
              class={css.thumbIcon}
              viewBox={`0 0 ${icon().width} ${icon().height}`}
              innerHTML={icon().body}
              aria-hidden="true"
            />
          </button>
          <Flex as="div" grow class={css.idSlot}>
            <Badge
              class={css.iconBadge}
              size={2}
              variant="soft"
              color="neutral"
            >
              {icon().name}
            </Badge>
          </Flex>
        </>
      )}
    </Show>
  </Flex>
);
