// The Solid 2 counterpart of `types.d.ts`: the same ambient types, with
// icon components typed against `@solidjs/web`.
//
// `unplugin-icons/types/solid` takes `ComponentProps` and `JSX` from
// `solid-js`, where Solid 2 no longer has them, which leaves every icon
// typed as `never`.

/// <reference types="vite/client" />
/// <reference types="@dev/vite-plugin-instrumentation-scope/types" />
/// <reference types="@dev/vite-plugin-svg-to-png/types" />
/// <reference types="@dev/vite-plugin-inline-script/types" />

declare module 'virtual:icons/*' {
  import type { ComponentProps, JSX } from '@solidjs/web';

  const component: (props: ComponentProps<'svg'>) => JSX.Element;
  export default component;
}
