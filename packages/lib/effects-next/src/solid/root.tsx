import { createContext, type ParentProps } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { ErrorScope } from './error-boundary';
import {
  createComponentController,
  type ComponentController,
} from './controller';

/**
 * The controller of the nearest root. It has no default, so reading a
 * plan outside a root fails with Solid's own missing-provider error.
 */
export const ControllerContext = createContext<ComponentController>();

/**
 * Wrap an application once, at its root. Every component beneath it
 * shares one graph, so the same plan reaches the same node wherever it
 * is read. Each root has a graph of its own.
 *
 * The root is also the outermost place to throw a failure into. One
 * thrown here is caught by whatever error boundary is above the root,
 * like any error thrown while rendering it.
 */
export const EffectsRoot = (props: ParentProps): JSX.Element => (
  <ControllerContext value={createComponentController()}>
    <ErrorScope>{props.children}</ErrorScope>
  </ControllerContext>
);
