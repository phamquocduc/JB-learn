import type { ComponentPropsWithoutRef, ReactNode } from 'react';

/**
 * Supported visual style variants for the Button component.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'badge';

/**
 * Supported sizing presets for the Button component.
 */
export type ButtonSize = 'badge' | 'sm' | 'md' | 'lg' | 'icon';

/**
 * Public props for the library-ready Button component.
 */
export interface ButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'disabled'> {
  /**
   * Visual style variant controlling color, border, and hover feedback.
   * @default 'primary'
   */
  variant?: ButtonVariant;
  /**
   * Size preset controlling height, padding, font size, and icon dimensions.
   * @default 'md'
   */
  size?: ButtonSize;
  /**
   * Native HTML button type attribute.
   * @default 'button'
   */
  type?: 'button' | 'submit' | 'reset';
  /**
   * Disables user interaction and applies disabled visual styling.
   * @default false
   */
  disabled?: boolean;
  /**
   * Shows an inline spinner, marks the button as `aria-busy="true"`, and blocks clicks.
   * @default false
   */
  loading?: boolean;
  /**
   * Additional utility classes appended to the root button element.
   * @default ''
   */
  className?: string;
  /**
   * Button content (label text and/or icons).
   */
  children?: ReactNode;
}
