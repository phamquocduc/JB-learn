import type { ComponentPropsWithoutRef } from 'react';

/**
 * Option item rendered inside the Select dropdown list.
 */
export interface SelectOption {
  /**
   * Underlying option value emitted to `onChange`.
   */
  value: string | number;

  /**
   * Display text shown for the option.
   */
  label: string;

  /**
   * Prevents the option from being selected when true.
   */
  disabled?: boolean;
}

/**
 * Props for the library-ready Select component.
 * Inherits all native `<button>` attributes except conflicting controlled keys.
 */
export interface SelectProps
  extends Omit<
    ComponentPropsWithoutRef<'button'>,
    'value' | 'onChange' | 'type' | 'children' | 'defaultValue'
  > {
  /**
   * Currently selected option value.
   */
  value?: string | number | null;

  /**
   * Callback invoked with the newly selected option value.
   */
  onChange?: (value: string | number) => void;

  /**
   * List of selectable options (primitives or `{ value, label, disabled }` objects).
   */
  options: Array<SelectOption | string | number>;

  /**
   * Placeholder text shown when no option matches `value`.
   */
  placeholder?: string;

  /**
   * Trigger sizing variant (`'sm'` for compact controls, `'md'` for standard forms).
   */
  size?: 'sm' | 'md';

  /**
   * Preferred placement relative to the trigger element.
   */
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';

  /**
   * Disables mobile Bottom Sheet transformation when rendered compactly inside another popup.
   */
  mobileSheet?: boolean;

  /**
   * Optional Tailwind z-index utility class for nested portal layering (e.g. `'z-[70]'`).
   */
  zIndexClass?: string;

  /**
   * Accessible label for the trigger button and listbox popup.
   */
  ariaLabel?: string;
}
