/**
 * Wiring tests for Link.
 *
 * Which schemes survive is covered in `props/__tests__/anchor.test.ts`;
 * here we only assert Link puts its `href` through that guard and
 * leaves the rest of the anchor alone.
 */

import { render, screen } from '@solidjs/testing-library';
import Link from '../link';

describe('Link', () => {
  it.each(['/about', 'mailto:hi@example.com'])(
    'renders %s verbatim',
    (href) => {
      render(() => (
        <Link testId="link" href={href}>
          Go
        </Link>
      ));

      expect(screen.getByTestId('link')).toHaveAttribute('href', href);
    },
  );

  it('adds no `rel` of its own', () => {
    render(() => (
      <Link testId="link" href="mailto:hi@example.com">
        Email
      </Link>
    ));

    expect(screen.getByTestId('link')).not.toHaveAttribute('rel');
  });

  it('passes a `rel` through, which is how a link opts out of the router', () => {
    render(() => (
      <Link testId="link" href="/report.pdf" rel="external noopener">
        Report
      </Link>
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
      <Link testId="link" href="javascript:alert(1)">
        Run
      </Link>
    ));

    expect(screen.getByTestId('link')).not.toHaveAttribute('href');
  });
});
