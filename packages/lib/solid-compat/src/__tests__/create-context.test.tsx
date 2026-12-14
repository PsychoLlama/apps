import { render } from '@solidjs/testing-library';
import { useContext } from 'solid-js';
import { createContext } from '@lib/solid-compat';

const ThemeContext = createContext<string | null>(null);

/** Reports the theme it finds, or `null` where there is no provider. */
const Reader = (props: { report: (theme: string | null) => void }) => {
  const theme = useContext(ThemeContext);

  // eslint-disable-next-line solid/reactivity -- Read once, on purpose.
  props.report(theme);
  return null;
};

describe('createContext', () => {
  it('provides its value to the components under it', () => {
    const report = vi.fn();
    render(() => (
      <ThemeContext value="dark">
        <Reader report={report} />
      </ThemeContext>
    ));

    expect(report).toHaveBeenCalledExactlyOnceWith('dark');
  });

  it('reads the default where there is no provider', () => {
    const report = vi.fn();
    render(() => <Reader report={report} />);

    expect(report).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('reads the nearest provider', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(() => (
      <ThemeContext value="dark">
        <Reader report={outer} />
        <ThemeContext value="light">
          <Reader report={inner} />
        </ThemeContext>
      </ThemeContext>
    ));

    expect(outer).toHaveBeenCalledExactlyOnceWith('dark');
    expect(inner).toHaveBeenCalledExactlyOnceWith('light');
  });
});
