import { type ParentComponent } from 'solid-js';
import { AppearanceToggle } from '@kit/settings';
import { SiteHeader, type SiteHeaderCrumb } from '@kit/shell';
import { LinkButton } from '@lib/ui';
import IconCog from 'virtual:icons/mdi/cog-outline';

interface SudokuHeaderProps {
  /** Breadcrumb past the app's root. Leave out on the home page. */
  trail?: SiteHeaderCrumb[];
}

/**
 * The app's header: the breadcrumb, the appearance toggle, and the way
 * into settings. Children go before those.
 */
export const SudokuHeader: ParentComponent<SudokuHeaderProps> = (props) => (
  <SiteHeader
    trail={props.trail}
    actions={
      <>
        {props.children}
        <AppearanceToggle />
        <LinkButton
          testId="settings"
          href="/settings"
          aria-label="Settings"
          variant="ghost"
          color="neutral"
        >
          <IconCog width="24" height="24" aria-hidden="true" />
        </LinkButton>
      </>
    }
  />
);
