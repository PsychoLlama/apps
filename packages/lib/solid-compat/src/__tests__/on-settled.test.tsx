import { render } from '@solidjs/testing-library';
import { onSettled } from '@lib/solid-compat';

describe('onSettled', () => {
  it('runs the callback once the component has rendered', async () => {
    const callback = vi.fn();
    const Probe = () => {
      onSettled(callback);

      return null;
    };

    render(() => <Probe />);

    await vi.waitFor(() => expect(callback).toHaveBeenCalledTimes(1));
  });

  it('runs a returned cleanup when the component is disposed', async () => {
    const cleanup = vi.fn();
    const Probe = () => {
      onSettled(() => cleanup);

      return null;
    };

    const { unmount } = render(() => <Probe />);
    await vi.waitFor(() => expect(cleanup).not.toHaveBeenCalled());

    unmount();

    await vi.waitFor(() => expect(cleanup).toHaveBeenCalledTimes(1));
  });
});
