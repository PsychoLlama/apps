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
 * A root on a controller made elsewhere. `<EffectsRoot>` is this on a
 * controller of its own. A test renders under one that shares the test
 * controller's graph.
 */
export const ControlledRoot = (
  props: ParentProps<{ controller: ComponentController }>,
): JSX.Element => (
  // A root has one controller for life, so the prop is read once.
  // eslint-disable-next-line solid/reactivity
  <ControllerContext value={props.controller}>
    <ErrorScope>{props.children}</ErrorScope>
  </ControllerContext>
);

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
  <ControlledRoot controller={createComponentController()}>
    {props.children}
  </ControlledRoot>
);
