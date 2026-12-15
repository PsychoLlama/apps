import { render, screen } from '@solidjs/testing-library';
import { Errored } from '@lib/solid-compat';

describe('Errored', () => {
  const Boom = (): never => {
    throw new Error('boom');
  };

  it('renders its children while nothing throws', () => {
    render(() => <Errored fallback="failed">fine</Errored>);

    expect(document.body).toHaveTextContent('fine');
  });

  it('renders the fallback in place of a subtree that throws', () => {
    render(() => (
      <Errored fallback="failed">
        <Boom />
      </Errored>
    ));

    expect(document.body).toHaveTextContent('failed');
  });

  it('hands a fallback callback the error through an accessor', () => {
    let caught: unknown;
    render(() => (
      <Errored
        fallback={(error) => {
          caught = error();

          return null;
        }}
      >
        <Boom />
      </Errored>
    ));

    expect(caught).toEqual(new Error('boom'));
  });

  it('renders the subtree again on reset', async () => {
    let failing = true;
    let retry = (): void => undefined;

    // Read once per render, so only a reset picks up the change.
    const Flaky = () => (failing ? <Boom /> : <>recovered</>);

    render(() => (
      <Errored
        fallback={(_error, reset) => {
          retry = reset;

          return <>failed</>;
        }}
      >
        <Flaky />
      </Errored>
    ));

    expect(document.body).toHaveTextContent('failed');

    failing = false;
    retry();
    await vi.waitFor(() => {
      expect(screen.getByText('recovered')).toBeInTheDocument();
    });
  });
});
