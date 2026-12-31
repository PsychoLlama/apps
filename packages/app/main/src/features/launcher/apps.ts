import type { Component } from 'solid-js';
import IconPalette from 'virtual:icons/mdi/palette-outline';
import IconQrcodeScan from 'virtual:icons/mdi/qrcode-scan';
import IconTextBox from 'virtual:icons/mdi/text-box-outline';
import IconGallery from 'virtual:icons/mdi/brush-variant';
import IconDotsGrid from 'virtual:icons/mdi/dots-grid';
import IconHammerWrench from 'virtual:icons/mdi/hammer-wrench';
import IconSwapHorizontal from 'virtual:icons/mdi/swap-horizontal';

/** An app the launcher links to. */
export interface AppEntry {
  name: string;
  href: string;
  description: string;
  Icon: Component<{ width?: string; height?: string; class?: string }>;
}

/**
 * Hard-coded launcher inventory. Add an entry only when the target
 * is actually navigable — there is no "coming soon" tier.
 */
export const APPS: ReadonlyArray<AppEntry> = [
  {
    name: 'Icon Editor',
    href: 'https://icon-editor.psychollama.io/',
    description:
      'Create app icons, favicons, and logos for non-commercial projects.',
    Icon: IconPalette,
  },
  {
    name: 'QR Kit',
    href: 'https://qr.psychollama.io/',
    description:
      'Scan QR codes with your camera. Decoding runs entirely on your device.',
    Icon: IconQrcodeScan,
  },
  {
    name: 'Beam',
    href: 'https://beam.psychollama.io/',
    description: 'Encrypted sharing between devices.',
    Icon: IconSwapHorizontal,
  },
  {
    name: 'Sudoku',
    href: 'https://sudoku.psychollama.io/',
    description: 'The classic number puzzle.',
    Icon: IconDotsGrid,
  },
];

/**
 * Tools for working *on* the suite rather than with it. They render
 * below a labelled divider so the launcher leads with the apps someone
 * actually came for.
 */
export const DEV_APPS: ReadonlyArray<AppEntry> = [
  {
    name: 'Logs',
    href: '/logs',
    description:
      'Browse and export the session logs this device has saved on disk.',
    Icon: IconTextBox,
  },
  {
    name: 'Gallery',
    href: 'https://gallery.psychollama.io/',
    description: 'Browse the component library and design system.',
    Icon: IconGallery,
  },
  {
    name: 'Scratchpad',
    href: '/scratchpad',
    description: 'Experiments and in-progress work.',
    Icon: IconHammerWrench,
  },
];
