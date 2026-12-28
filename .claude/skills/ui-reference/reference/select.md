# Select

Button showing the chosen option, with a list of options that opens over it. Renders inline, not in a portal. Options are data, not children. Name it with a `<label for>` or `aria-label`.

## Props

Base: `<button>` attributes (except `type`, `role`, `value`, `children`, `color`, `onChange`, `onClick`, `onPointerDown`, `onKeyUp`), margin props, skeleton props.

- `testId` (required): Test identifier rendered as `data-testid` on the button. The list gets `{testId}-list`, and each option `{testId}-list-{value}`.
- `options` (required): Array of `SelectOption` and `SelectOptionGroup`, in order.
- `value` (required): Value of the chosen option, or `undefined` for none. Fully controlled — there is no `defaultValue`.
- `onValueChange` (required): Fires when the user chooses a different option.
- `placeholder`: Text shown while nothing is chosen.
- `size` (=`2`): Visual size. `1 | 2 | 3`.
- `variant` (=`'surface'`): Visual treatment of the button. `'surface' | 'soft' | 'ghost'`.
- `listVariant` (=`'solid'`): Highlighted option paint. `'solid' | 'soft'`.
- `color` (=`'accent'`): Palette for the highlighted option, and for a `soft` or `ghost` button. `'accent' | 'neutral'`.
- `radius`: Button rounding. `'none' | 'small' | 'medium' | 'large' | 'full'`. Omit to inherit the rounding implied by `size`.
- `disabled` (=`false`): Disables interaction and form submission.
- `name`: Form-submit name. Omit to leave the value out of the form.
- `form`: Associates the value with a form by id.
- `required` (=`false`): Blocks form submission until an option is chosen.
- `autocomplete`: Browser autofill hint.
- `class`: Class merged onto the box around the button. Set a width here.

## SelectOption

- `value` (required): Value reported when chosen. Unique within the select.
- `label` (required): Text shown for the option, and on the button once chosen.
- `disabled` (=`false`): Skipped for focus, selection, and typeahead.

## SelectOptionGroup

Run of options with a separator on either side.

- `options` (required): Array of `SelectOption`.
- `label`: Heading over the group. Omit for separators alone.
