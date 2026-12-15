/**
 * Wiring tests for LinkButton.
 *
 * The scheme matrix is covered in `props/__tests__/native.test.ts`; here we
 * only assert LinkButton actually routes its `href` through that detector. A
 * native link carries `rel="external"`, which is what tells the router to
 * leave it alone, and a router link does not: that's our discriminator.
 */

import { StandaloneRouter } from '@lib/solid-compat/router';
import { render, screen } from '@solidjs/testing-library';
import LinkButton from '../link-button';

describe('LinkButton', () => {
  const renderedNatively = (testId: string) =>
    (screen.getByTestId(testId).getAttribute('rel') ?? '')
      .split(' ')
      .includes('external');

  it('renders a native anchor for an inferred scheme, preserving the href verbatim', () => {
    render(() => (
      <StandaloneRouter>
        <LinkButton testId="link" href="mailto:hi@example.com">
          Email
        </LinkButton>
      </StandaloneRouter>
    ));

    const link = screen.getByTestId('link');
    expect(link).toHaveAttribute('href', 'mailto:hi@example.com');
    expect(renderedNatively('link')).toBe(true);
  });

  it('renders the router link for an in-app path', () => {
    render(() => (
      <StandaloneRouter>
        <LinkButton testId="link" href="/about">
          About
        </LinkButton>
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('link')).toHaveAttribute('href', '/about');
    expect(renderedNatively('link')).toBe(false);
  });

  it('honors an explicit `native` over the inferred default', () => {
    render(() => (
      <StandaloneRouter>
        <LinkButton testId="link" href="/about" native>
          About
        </LinkButton>
      </StandaloneRouter>
    ));

    expect(renderedNatively('link')).toBe(true);
  });

  it('keeps a `rel` passed to a native link beside its own', () => {
    render(() => (
      <StandaloneRouter>
        <LinkButton testId="link" href="/report.pdf" native rel="noopener">
          Report
        </LinkButton>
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
        <LinkButton testId="link" href="javascript:alert(1)">
          Run
        </LinkButton>
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('link')).not.toHaveAttribute('href');
  });
});
