// Ambient types for everything `substrate()` always provides: Vite's
// client env, icon components, `import.meta.INSTRUMENTATION_SCOPE`, and
// the `?to-png=<size>` / `?inline-script` imports. Opt-in plugins
// (`pwa`, icon packs) ship their own `/types` for the modules that use
// them.
//
// Icon components are declared here, not taken from
// `unplugin-icons/types/solid`: that takes `ComponentProps` and `JSX`
// from `solid-js`, where Solid 2 no longer has them, which leaves every
// icon typed as `never`.

/// <reference types="vite/client" />
/// <reference types="@dev/vite-plugin-instrumentation-scope/types" />
/// <reference types="@dev/vite-plugin-svg-to-png/types" />
/// <reference types="@dev/vite-plugin-inline-script/types" />

declare module 'virtual:icons/*' {
  import type { ComponentProps, JSX } from '@solidjs/web';

  const component: (props: ComponentProps<'svg'>) => JSX.Element;
  export default component;
}
