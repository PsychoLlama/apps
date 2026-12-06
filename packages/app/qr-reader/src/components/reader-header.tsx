import { type Component } from 'solid-js';
import { AppearanceToggle } from '@app/settings/components';
import { SiteHeader, type SiteHeaderCrumb } from '@lib/shell';
import { LinkButton } from '@lib/ui';
import IconCog from 'virtual:icons/mdi/cog-outline';
import IconHistory from 'virtual:icons/mdi/history';

interface ReaderHeaderProps {
  /** Breadcrumb past the app's root. Empty on the home page. */
  trail?: SiteHeaderCrumb[];
}

/**
 * The reader's header: the breadcrumb, plus the light/dark toggle and the
 * ways into the scan history and settings.
 */
export const ReaderHeader: Component<ReaderHeaderProps> = (props) => (
  <SiteHeader
    trail={props.trail}
    actions={
      <>
        <AppearanceToggle />
        <LinkButton
          testId="history"
          href="/history"
          aria-label="History"
          variant="ghost"
          color="neutral"
        >
          <IconHistory width="24" height="24" aria-hidden="true" />
        </LinkButton>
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
