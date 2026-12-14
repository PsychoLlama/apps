/**
 * Temporary stand-ins for Solid 2 APIs, for the incremental migration
 * off Solid 1. Each layer names the API it replaces; delete this package
 * once the migration ends.
 */
export { createEffect, type EffectOptions } from './create-effect.ts';
export { defaults } from './defaults.ts';
export type { WithDefaults } from '../defaults-types.ts';
export { omit } from './omit.ts';
export { merge } from './merge.ts';
export { dynamic } from './dynamic.ts';
export type { JSX } from 'solid-js';
export { FileRoutes, type FileRoutesProps } from './file-routes.tsx';
