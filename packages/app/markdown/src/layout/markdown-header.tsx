import { type ParentComponent } from 'solid-js';
import { AppearanceToggle } from '@kit/settings';
import { SiteHeader } from '@kit/shell';

interface MarkdownHeaderProps {
  /** The page's name, after the app's. Leave out on the home page. */
  title?: string;
}

/**
 * The app's header: the breadcrumb and the appearance toggle. Children go
 * before the toggle.
 */
export const MarkdownHeader: ParentComponent<MarkdownHeaderProps> = (props) => (
  <SiteHeader
    title={props.title}
    actions={
      <>
        {props.children}
        <AppearanceToggle />
      </>
    }
  />
);
