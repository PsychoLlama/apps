import type { JSX } from '@lib/solid-compat';

/**
 * Required platform hints for text input components — a forcing
 * function for authors. Required so every author actively chooses, or
 * passes `undefined` as a deliberate "considered, no preset applies."
 * `undefined` omits the attribute, matching the browser default.
 */
export interface RequiredInputHintProps {
  autocomplete: JSX.InputHTMLAttributes<HTMLInputElement>['autocomplete'];
  autocapitalize: JSX.InputHTMLAttributes<HTMLInputElement>['autocapitalize'];
  enterkeyhint: JSX.InputHTMLAttributes<HTMLInputElement>['enterkeyhint'];
}
