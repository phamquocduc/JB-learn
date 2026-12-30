import type { ComponentPropsWithoutRef, ReactNode } from 'react';

/**
 * Supported size presets for PillRadioGroup options.
 */
export type PillRadioSize = 'xs' | 'sm' | 'md';

/**
 * Object definition for an individual pill radio option.
 */
export interface PillRadioOptionItem {
  value: string | number;
  label: ReactNode;
  disabled?: boolean;
  /**
   * Optional Tailwind utility classes applied when this pill is active.
   */
  activeClassName?: string;
  /**
   * Optional Tailwind utility classes applied when this pill is inactive.
   */
  inactiveClassName?: string;
}

export type PillRadioOption = string | number | PillRadioOptionItem;

/**
 * Public props for the library-ready PillRadioGroup component.
 */
export interface PillRadioGroupProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  /**
   * List of primitive or object options rendered as selectable pills.
   * @default []
   */
  options?: PillRadioOption[];
  /**
   * Currently selected option value.
   */
  value?: string | number | null;
  /**
   * Callback invoked with the selected option value.
   */
  onChange?: (value: string | number) => void;
  /**
   * Accessible label for the radiogroup container.
   */
  ariaLabel?: string;
  /**
   * Size preset controlling pill height, horizontal padding, and font size.
   * @default 'sm'
   */
  size?: PillRadioSize;
  /**
   * Disables all pill options within the group.
   * @default false
   */
  disabled?: boolean;
  /**
   * Additional utility classes appended to the radiogroup container.
   * @default ''
   */
  className?: string;
}
