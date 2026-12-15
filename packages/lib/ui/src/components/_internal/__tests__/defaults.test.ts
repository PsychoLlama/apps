import { $PROXY } from 'solid-js';
import { defaults } from '../defaults';

/**
 * Props shaped like the ones `<Comp {...source()} />` hands a component:
 * a proxy whose keys come and go with `source`, which Solid's prop
 * helpers take a separate path for.
 */
const spreadProps = <T extends object>(source: () => T): T =>
  new Proxy({} as T, {
    get: (_target, key) => Reflect.get(source(), key),
    has: (_target, key) => key === $PROXY || key in source(),
    ownKeys: () => Reflect.ownKeys(source()),
    getOwnPropertyDescriptor: (_target, key) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(source(), key);
      return descriptor && { ...descriptor, configurable: true };
    },
  });

interface Props {
  size?: number;
  label?: string | null;
  id?: string;
}

describe('defaults', () => {
  it('fills in a prop that was never passed', () => {
    const raw: Props = { id: 'a' };
    const props = defaults(raw, { size: 2 });

    expect(props.size).toBe(2);
    expect(props.id).toBe('a');
  });

  it('fills in a prop passed as undefined', () => {
    const raw: Props = { size: undefined };
    const props = defaults(raw, { size: 2 });

    expect(props.size).toBe(2);
  });

  it('keeps a value that was passed, falsy or not', () => {
    const raw: Props = { size: 0, label: null };
    const props = defaults(raw, { size: 2, label: 'fallback' });

    expect(props.size).toBe(0);
    expect(props.label).toBeNull();
  });

  it('lists fallback keys alongside the passed ones', () => {
    const raw: Props = { id: 'a' };
    const props = defaults(raw, { size: 2 });

    expect(Object.keys(props).sort()).toEqual(['id', 'size']);
    expect('size' in props).toBe(true);
  });

  it('follows a dynamic prop in and out of undefined', () => {
    let size: number | undefined;
    const raw: Props = {
      get size() {
        return size;
      },
    };

    const props = defaults(raw, { size: 2 });

    expect(props.size).toBe(2);
    size = 5;
    expect(props.size).toBe(5);
    size = undefined;
    expect(props.size).toBe(2);
  });

  it('follows props that arrive through a spread', () => {
    let current: Props = {};
    const props = defaults(
      spreadProps(() => current),
      { size: 2 },
    );

    expect(props.size).toBe(2);
    current = { size: 5 };
    expect(props.size).toBe(5);
    current = { size: undefined };
    expect(props.size).toBe(2);
  });
});
