/**
 * The Solid 1 half of `@lib/solid-compat`: stand-ins for Solid 2's APIs,
 * under Solid 2's names. `../v2` is the other half, and exports the same
 * names from Solid 2 itself.
 */
export { batch } from './batch.ts';
export { createContext, type Context } from './create-context.ts';
export { createEffect, type EffectOptions } from './create-effect.ts';
export { defaults } from './defaults.ts';
export type { WithDefaults } from '../defaults-types.ts';
export { dynamic, isStatic, type DynamicOptions } from './dynamic.ts';
export { Errored } from './errored.ts';
export { For } from './for.ts';
export { isServer } from './is-server.ts';
export { merge } from './merge.ts';
export { NoHydration } from './no-hydration.ts';
export { omit } from './omit.ts';
export { onSettled } from './on-settled.ts';
export type { ComponentProps, JSX, ValidComponent } from 'solid-js';
