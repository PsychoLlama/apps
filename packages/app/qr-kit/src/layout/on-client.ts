import { task } from '@lib/effects-next';

/**
 * Whether the page is past its pre-render. Read it with `useClientValue`
 * and an initial `false` to hold back what only the browser can know,
 * such as the address's fragment.
 */
export const $onClient = task(() => true);
