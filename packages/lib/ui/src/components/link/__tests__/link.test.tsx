/**
 * Wiring tests for Link.
 *
 * The scheme matrix is covered in `props/__tests__/native.test.ts`; here we
 * only assert Link actually routes its `href` through that detector. A
 * native link carries `rel="external"`, which is what tells the router to
 * leave it alone, and a router link does not: that's our discriminator.
 */

import { StandaloneRouter } from '@lib/solid-compat/router';
import { render, screen } from '@solidjs/testing-library';
import Link from '../link';

describe('Link', () => {
  const renderedNatively = (testId: string) =>
    (screen.getByTestId(testId).getAttribute('rel') ?? '')
      .split(' ')
      .includes('external');

  it('renders a native anchor for an inferred scheme, preserving the href verbatim', () => {
    render(() => (
      <StandaloneRouter>
        <Link testId="link" href="mailto:hi@example.com">
          Email
        </Link>
      </StandaloneRouter>
    ));

    const link = screen.getByTestId('link');
    expect(link).toHaveAttribute('href', 'mailto:hi@example.com');
    expect(renderedNatively('link')).toBe(true);
  });

  it('renders the router link for an in-app path', () => {
    render(() => (
      <StandaloneRouter>
        <Link testId="link" href="/about">
          About
        </Link>
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('link')).toHaveAttribute('href', '/about');
    expect(renderedNatively('link')).toBe(false);
  });

  it('honors an explicit `native` over the inferred default', () => {
    render(() => (
      <StandaloneRouter>
        <Link testId="link" href="/about" native>
          About
        </Link>
      </StandaloneRouter>
    ));

    expect(renderedNatively('link')).toBe(true);
  });

  it('keeps a `rel` passed to a native link beside its own', () => {
    render(() => (
      <StandaloneRouter>
        <Link testId="link" href="/report.pdf" native rel="noopener">
          Report
        </Link>
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('link')).toHaveAttribute(
      'rel',
      'noopener external',
    );
  });

  it('drops an href that would run script', () => {
    render(() => (
      <StandaloneRouter>
        {/* The guard against exactly this is what is under test. */}
        {/* eslint-disable-next-line solid/jsx-no-script-url */}
        <Link testId="link" href="javascript:alert(1)">
          Run
        </Link>
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('link')).not.toHaveAttribute('href');
  });
});
