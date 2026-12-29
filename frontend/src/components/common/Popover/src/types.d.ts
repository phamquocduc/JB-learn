import type { ComponentPropsWithoutRef, ReactNode, RefObject } from 'react';

/**
 * Props for the floating Popover component.
 * Inherits all native `<div>` attributes except `children`.
 */
export interface PopoverProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /**
   * Controls whether the popover portal is mounted and visible.
   */
  open: boolean;

  /**
   * Callback invoked when the user presses Escape or clicks outside the anchor and content.
   */
  onClose?: () => void;

  /**
   * Ref pointing to the anchor element used to calculate popover coordinates.
   */
  anchorRef: RefObject<HTMLElement | null>;

  /**
   * Preferred placement side and horizontal alignment relative to the anchor.
   */
  placement?:
    | 'bottom-start'
    | 'bottom-end'
    | 'top-start'
    | 'top-end'
    | 'right'
    | 'left';

  /**
   * Gap in pixels between the anchor edge and the floating popover surface.
   */
  sideOffset?: number;

  /**
   * Minimum safe distance in pixels from any viewport edge.
   */
  viewportPadding?: number;

  /**
   * When true, matches the popover width to the anchor element's rendered width.
   */
  matchTriggerWidth?: boolean;

  /**
   * When true, displays as a mobile bottom sheet on viewports narrower than 640px.
   */
  mobileSheet?: boolean;

  /**
   * Accessible label applied to the floating dialog surface.
   */
  ariaLabel?: string;

  /**
   * Content rendered inside the popover surface.
   */
  children?: ReactNode;
}
