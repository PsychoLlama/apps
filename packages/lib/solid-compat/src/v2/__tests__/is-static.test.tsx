import { render } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { defaults, isStatic, omit } from '../index';

interface ProbeProps {
  as?: string;
  size?: number;

  /** Receives the props the component was called with. */
  inspect: (props: ProbeProps) => void;
}

/** Hands its props to the test, as the compiler built them. */
const Probe = (props: ProbeProps) => {
  // eslint-disable-next-line solid/reactivity -- Read once, on purpose.
  props.inspect(props);
  return null;
};

describe('isStatic', () => {
  it('calls a literal prop static', () => {
    let result: boolean | undefined;
    render(() => (
      <Probe as="p" inspect={(props) => (result = isStatic(props, 'as'))} />
    ));

    expect(result).toBe(true);
  });

  it('calls an expression prop dynamic', () => {
    const [tag] = createSignal('p');
    let result: boolean | undefined;
    render(() => (
      <Probe as={tag()} inspect={(props) => (result = isStatic(props, 'as'))} />
    ));

    expect(result).toBe(false);
  });

  it('sees a literal through `omit`', () => {
    const [size] = createSignal(2);
    let result: boolean | undefined;
    render(() => (
      <Probe
        as="p"
        size={size()}
        inspect={(props) => (result = isStatic(omit(props, 'size'), 'as'))}
      />
    ));

    expect(result).toBe(true);
  });

  // Why components ask the props they were called with: `defaults` lays
  // a getter over each key it fills.
  it('calls a key filled by `defaults` dynamic', () => {
    let result: boolean | undefined;
    render(() => (
      <Probe
        as="p"
        inspect={(props) =>
          (result = isStatic(defaults(props, { as: 'span' }), 'as'))
        }
      />
    ));

    expect(result).toBe(false);
  });
});
