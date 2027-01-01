import { styleVariants } from '@vanilla-extract/css';

/** Line lengths, varied so the block reads as prose. */
export const line = styleVariants({
  title: { width: '40%' },
  long: { width: '95%' },
  medium: { width: '85%' },
  short: { width: '60%' },
});
