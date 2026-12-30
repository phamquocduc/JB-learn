import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from 'react';

/**
 * Supported sizing presets for the Toggle component.
 */
export type ToggleSize = 'sm' | 'md';

/**
 * Public props for the library-ready Toggle switch component.
 */
export interface ToggleProps
  extends Omit<ComponentPropsWithoutRef<'button'>, 'onChange' | 'disabled'> {
  /**
   * Controlled checked state of the switch.
   * @default false
   */
  checked?: boolean;
  /**
   * Callback fired when the user toggles the switch.
   */
  onChange?: (checked: boolean, event: MouseEvent<HTMLButtonElement>) => void;
  /**
   * Optional visible label rendered beside the switch.
   */
  label?: ReactNode;
  /**
   * Accessible label forwarded to `aria-label` when no visible label is provided.
   */
  ariaLabel?: string;
  /**
   * Size preset controlling track and thumb dimensions.
   * @default 'sm'
   */
  size?: ToggleSize;
  /**
   * Disables user interaction and applies disabled styling.
   * @default false
   */
  disabled?: boolean;
  /**
   * Extra utility classes appended to the root element.
   * @default ''
   */
  className?: string;
}
