import type { Component, ParentProps } from 'solid-js';
import type { ComponentController } from '../solid/controller';
import { ControlledRoot } from '../solid/root';

/** A root on `controller`, to render the components under test in. */
export const createRenderContext =
  (controller: ComponentController): Component<ParentProps> =>
  (props) => (
    <ControlledRoot controller={controller}>{props.children}</ControlledRoot>
  );
