import React, { memo } from 'react';
import { createPortal } from 'react-dom';
import { usePopover } from './usePopover.js';

/**
 * Library-ready floating Popover rendered through a DOM portal with collision-aware
 * auto-flip positioning on desktop and an optional Bottom Sheet layout on mobile.
 *
 * @param {import('./types').PopoverProps} props
 */
function PopoverComponent({
  open = false,
  onClose,
  anchorRef,
  placement = 'bottom-start',
  sideOffset,
  viewportPadding,
  matchTriggerWidth = false,
  mobileSheet = true,
  ariaLabel,
  className = '',
  children,
  ...rest
}) {
  const { isMobile, getContentProps } = usePopover({
    open,
    onClose,
    anchorRef,
    placement,
    sideOffset,
    viewportPadding,
    matchTriggerWidth,
    mobileSheet,
    ariaLabel,
  });

  if (!open || typeof document === 'undefined') return null;

  const surfaceCls = isMobile
    ? `fixed inset-x-0 bottom-0 z-[60] max-h-[90dvh] overflow-y-auto rounded-t-surface border border-slate-200 bg-white shadow-sm ${className}`.trim()
    : `z-[60] overflow-y-auto rounded-surface border border-slate-200 bg-white shadow-sm ${className}`.trim();

  return createPortal(
    <>
      {isMobile && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/40 animate-backdrop-in"
          onClick={onClose}
        />
      )}
      <div {...getContentProps(rest)} className={surfaceCls}>
        {isMobile && (
          <div className="flex justify-center pt-2 pb-1">
            <div className="w-10 h-1 rounded-full bg-slate-200" />
          </div>
        )}
        {children}
      </div>
    </>,
    document.body
  );
}

const Popover = memo(PopoverComponent);
export default Popover;
