/**
 * Wiring tests for LinkButton.
 *
 * Which schemes survive is covered in `props/__tests__/anchor.test.ts`;
 * here we only assert LinkButton puts its `href` through that guard and
 * leaves the rest of the anchor alone.
 */

import { render, screen } from '@solidjs/testing-library';
import LinkButton from '../link-button';

describe('LinkButton', () => {
  it.each(['/about', 'mailto:hi@example.com'])(
    'renders %s verbatim',
    (href) => {
      render(() => (
        <LinkButton testId="link" href={href}>
          Go
        </LinkButton>
      ));

      expect(screen.getByTestId('link')).toHaveAttribute('href', href);
    },
  );

  it('adds no `rel` of its own', () => {
    render(() => (
      <LinkButton testId="link" href="mailto:hi@example.com">
        Email
      </LinkButton>
    ));

    expect(screen.getByTestId('link')).not.toHaveAttribute('rel');
  });

  it('passes a `rel` through, which is how a link opts out of the router', () => {
    render(() => (
      <LinkButton testId="link" href="/report.pdf" rel="external noopener">
        Report
      </LinkButton>
    ));

    expect(screen.getByTestId('link')).toHaveAttribute(
      'rel',
      'external noopener',
    );
  });

  it('drops an href that would run script', () => {
    render(() => (
      // The guard against exactly this is what is under test.
      // eslint-disable-next-line solid/jsx-no-script-url
      <LinkButton testId="link" href="javascript:alert(1)">
        Run
      </LinkButton>
    ));

    expect(screen.getByTestId('link')).not.toHaveAttribute('href');
  });
});
