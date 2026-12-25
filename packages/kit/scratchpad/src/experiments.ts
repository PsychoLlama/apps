import type { Component } from 'solid-js';
import IconClock from 'virtual:icons/mdi/clock-outline';
import IconTooltip from 'virtual:icons/mdi/tooltip-outline';

/** One experiment, listed on the scratchpad's front page. */
export interface ExperimentEntry {
  id: string;
  name: string;
  href: string;
  description: string;
  Icon: Component<{ width?: string; height?: string; class?: string }>;
}

/**
 * Every experiment living under `/scratchpad`, one entry per
 * directory here. Mount its page first, then list it here — an entry with
 * nothing behind it is a dead link, and there's no "planned" tier.
 */
export const EXPERIMENTS: ReadonlyArray<ExperimentEntry> = [
  {
    id: 'floating-ui',
    name: 'Floating UI',
    href: '/scratchpad/floating-ui',
    description:
      'Interactive testing for anchored window placement primitives.',
    Icon: IconTooltip,
  },
  {
    id: 'pocket-watch',
    name: 'Pocket watch',
    href: '/scratchpad/pocket-watch',
    description:
      'A running mechanical watch in 3D. Turn it over, pull it apart.',
    Icon: IconClock,
  },
];
