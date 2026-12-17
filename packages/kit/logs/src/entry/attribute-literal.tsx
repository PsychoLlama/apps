import { Code } from '@lib/ui';
import * as css from './log-entry.css';

/** A value as JSON, in the monospace face. Callers color it by type. */
export const AttributeLiteral = (props: {
  class?: string;
  children: string;
}) => (
  <Code
    size={1}
    variant="ghost"
    color="neutral"
    class={props.class ? `${css.literal} ${props.class}` : css.literal}
  >
    {props.children}
  </Code>
);
