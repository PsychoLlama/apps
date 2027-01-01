import { Show } from 'solid-js';
import type { Component } from 'solid-js';
import { Link } from '@solidjs/meta';
import type { IconEditorState } from '../editor';
import { renderSvgFile } from './svg';

interface FaviconProps {
  /** Reactive icon state to show in the browser tab. */
  state: IconEditorState;
}

/**
 * Shows the chosen icon in the browser tab, as it exports. Replaces the
 * app's own favicon, which returns when no icon is chosen.
 */
export const Favicon: Component<FaviconProps> = (props) => (
  <Show when={props.state.icon}>
    {/* Same `rel` and `type` as the app's link. A match is what makes
        this replace it. */}
    <Link
      rel="icon"
      type="image/svg+xml"
      href={`data:image/svg+xml,${encodeURIComponent(renderSvgFile(props.state))}`}
    />
  </Show>
);
