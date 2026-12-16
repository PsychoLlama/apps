/**
 * Internal context shared between `CheckboxGroupRoot` and
 * `CheckboxGroupItem`.
 *
 * Items pull visual config (size, variant, color) plus the shared
 * multi-select wiring (`MultiSelectState`) so each item only declares
 * its own `value` and optional `disabled`.
 */

import { type Accessor, createContext } from 'solid-js';
import type { MultiSelectState } from '../_internal/checkbox-multi-select';
import type {
  CheckboxColor,
  CheckboxSize,
  CheckboxVariant,
} from '../checkbox/checkbox';

export interface CheckboxGroupContextValue extends MultiSelectState {
  size: Accessor<CheckboxSize>;
  variant: Accessor<CheckboxVariant>;
  color: Accessor<CheckboxColor>;
}

export const CheckboxGroupContext = createContext<CheckboxGroupContextValue>();
