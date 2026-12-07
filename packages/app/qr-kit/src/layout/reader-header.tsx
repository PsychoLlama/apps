import { type Component } from 'solid-js';
import { SiteHeader, type SiteHeaderCrumb } from '@lib/shell';
import IconCog from 'virtual:icons/mdi/cog-outline';
import IconHistory from 'virtual:icons/mdi/history';
import IconQrcodePlus from 'virtual:icons/mdi/qrcode-plus';
import { HeaderLink } from './header-link';

interface ReaderHeaderProps {
  /** Breadcrumb past the app's root. Empty on the home page. */
  trail?: SiteHeaderCrumb[];
}

/**
 * The app's header: the breadcrumb, plus the ways into the generator,
 * the history, and settings.
 */
export const ReaderHeader: Component<ReaderHeaderProps> = (props) => (
  <SiteHeader
    trail={props.trail}
    actions={
      <>
        <HeaderLink
          testId="generate"
          href="/generate"
          label="Generate"
          icon={IconQrcodePlus}
        />
        <HeaderLink
          testId="history"
          href="/history"
          label="History"
          icon={IconHistory}
        />
        <HeaderLink
          testId="settings"
          href="/settings"
          label="Settings"
          icon={IconCog}
        />
      </>
    }
  />
);
