import type { Component } from 'solid-js';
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
 * Every experiment living under `/scratchpad`, one entry per route file
 * beside this one. Add the route first, then list it here — an entry with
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
];
