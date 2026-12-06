import { type Component } from 'solid-js';
import { AppearanceToggle } from '@app/settings/components';
import { SiteHeader, type SiteHeaderCrumb } from '@lib/shell';

interface ReaderHeaderProps {
  /** Breadcrumb past the app's root. Empty on the home page. */
  trail?: SiteHeaderCrumb[];
}

/** The reader's header: the breadcrumb and the light/dark toggle. */
export const ReaderHeader: Component<ReaderHeaderProps> = (props) => (
  <SiteHeader trail={props.trail} actions={<AppearanceToggle />} />
);
