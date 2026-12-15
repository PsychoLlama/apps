import { render, screen } from '@solidjs/testing-library';
import { RouterLink, StandaloneRouter } from '@lib/solid-compat/router';

describe('@lib/solid-compat/router', () => {
  it('renders a link as an anchor with its attributes', () => {
    render(() => (
      <StandaloneRouter>
        <RouterLink href="/settings" class="link" data-testid="link">
          Settings
        </RouterLink>
      </StandaloneRouter>
    ));

    const link = screen.getByTestId('link');
    expect(link.tagName).toBe('A');
    expect(link).toHaveAttribute('href', '/settings');
    expect(link).toHaveClass('link');
    expect(link).toHaveTextContent('Settings');
  });

  it('accepts the attributes the router reads', () => {
    render(() => (
      <StandaloneRouter>
        <RouterLink
          href="/settings"
          replace
          noscroll
          state={JSON.stringify({ from: 'home' })}
          data-testid="link"
        />
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('link')).toHaveAttribute('href', '/settings');
  });

  it('renders several children inside the router', () => {
    render(() => (
      <StandaloneRouter>
        <RouterLink href="/a" data-testid="a" />
        <RouterLink href="/b" data-testid="b" />
      </StandaloneRouter>
    ));

    expect(screen.getByTestId('a')).toBeInTheDocument();
    expect(screen.getByTestId('b')).toBeInTheDocument();
  });
});
