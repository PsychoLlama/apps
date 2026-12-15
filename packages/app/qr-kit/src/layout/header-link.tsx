import { type Component } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { LinkButton, Tooltip } from '@lib/ui';

interface HeaderLinkProps {
  /** Test identifier for the link. Its tooltip gets `{testId}-tooltip`. */
  testId: string;

  /** Where the link goes. */
  href: string;

  /** Names the destination: the tooltip's text and the link's name. */
  label: string;

  /** The icon shown in the header. */
  icon: Component<JSX.SvgSVGAttributes<SVGSVGElement>>;
}

/**
 * An icon-only link for the header, with a tooltip saying where it goes.
 */
export const HeaderLink: Component<HeaderLinkProps> = (props) => (
  <Tooltip
    display="block"
    content={props.label}
    side="bottom"
    align="end"
    hoverable={false}
    testId={`${props.testId}-tooltip`}
  >
    {({ 'aria-describedby': labelId, ...trigger }) => (
      <LinkButton
        {...trigger}
        // The tooltip is the name, so it labels rather than describes.
        aria-labelledby={labelId}
        testId={props.testId}
        href={props.href}
        variant="ghost"
        color="neutral"
      >
        <props.icon width="24" height="24" aria-hidden="true" />
      </LinkButton>
    )}
  </Tooltip>
);
