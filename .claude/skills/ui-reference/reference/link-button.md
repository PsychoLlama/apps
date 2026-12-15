# LinkButton

Anchor styled as a button, for navigation actions. Reach for it over `Button` when the action navigates.

## Props

Base: `<a>` attributes, margin props, skeleton props, testId props.

- `href`: Destination URL.
- `size` (=`2`): Visual size. `1 | 2 | 3 | 4`.
- `variant` (=`'solid'`): Visual treatment. `'solid' | 'soft' | 'surface' | 'outline' | 'ghost'`.
- `color` (=`'accent'`): Semantic color. `'accent' | 'neutral' | 'danger' | 'warning' | 'success'`.
- `radius`: Corner radius override. `'none' | 'small' | 'medium' | 'large' | 'full'`. Defaults to a size-based radius.
- `native`: Render a plain `<a>`, skipping in-app routing. Inferred from `href` when omitted — `mailto:`, `tel:`, `sms:`, and `blob:` default to native. Adds `rel="external"`.
- `replace`: Replace the current history entry instead of pushing one.
- `noscroll`: Keep the scroll position after navigating.
- `state`: History state to push with the navigation, as JSON.
