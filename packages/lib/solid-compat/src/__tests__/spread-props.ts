import { $PROXY } from 'solid-js';

/**
 * Props shaped like the ones `<Comp {...source()} />` hands a component:
 * a proxy whose keys come and go with `source`, which Solid's prop
 * helpers take a separate path for.
 */
export const spreadProps = <T extends object>(source: () => T): T =>
  new Proxy({} as T, {
    get: (_target, key) => Reflect.get(source(), key),
    has: (_target, key) => key === $PROXY || key in source(),
    ownKeys: () => Reflect.ownKeys(source()),
    getOwnPropertyDescriptor: (_target, key) => {
      const descriptor = Reflect.getOwnPropertyDescriptor(source(), key);
      return descriptor && { ...descriptor, configurable: true };
    },
  });
