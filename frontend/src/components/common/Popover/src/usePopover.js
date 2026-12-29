import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import {
  DEFAULT_SIDE_OFFSET,
  DEFAULT_VIEWPORT_PADDING,
  MOBILE_BREAKPOINT_PX,
} from './constants.js';
import { computePopoverPosition } from './utils.js';

// LIFO stack of currently open popover tokens so Escape only dismisses the topmost layer.
const openPopoverStack = [];

/**
 * Headless hook for collision-aware floating popovers rendered via Portal.
 * Handles auto-flip (top/bottom), horizontal viewport clamping, trigger width matching,
 * scroll/resize repositioning, Escape key dismissal, and outside-press detection.
 *
 * @param {import('./types').PopoverProps} options
 */
export function usePopover({
  open = false,
  onClose,
  anchorRef,
  placement = 'bottom-start',
  sideOffset = DEFAULT_SIDE_OFFSET,
  viewportPadding = DEFAULT_VIEWPORT_PADDING,
  matchTriggerWidth = false,
  mobileSheet = true,
  ariaLabel,
}) {
  const contentRef = useRef(null);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT_PX : false
  );
  const [position, setPosition] = useState({
    side: placement.split('-')[0] || 'bottom',
    top: -9999,
    bottom: undefined,
    left: -9999,
    right: undefined,
    width: undefined,
    maxHeight: undefined,
  });

  const updatePosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const mobile = window.innerWidth < MOBILE_BREAKPOINT_PX;
    setIsMobile(mobile);
    if (mobile && mobileSheet) return;

    const anchorEl = anchorRef?.current;
    const contentEl = contentRef.current;
    if (!anchorEl || !contentEl) return;

    const anchorRect = anchorEl.getBoundingClientRect();
    const contentRect = contentEl.getBoundingClientRect();
    const next = computePopoverPosition({
      anchorRect,
      popoverSize: {
        width: matchTriggerWidth
          ? anchorRect.width
          : contentRect.width || contentEl.scrollWidth || anchorRect.width,
        height: contentEl.scrollHeight || contentEl.offsetHeight || contentRect.height || 0,
      },
      viewport: {
        width: document.documentElement.clientWidth || window.innerWidth,
        height: document.documentElement.clientHeight || window.innerHeight,
      },
      placement,
      sideOffset,
      viewportPadding,
      matchTriggerWidth,
    });
    setPosition(next);
  }, [anchorRef, placement, sideOffset, viewportPadding, matchTriggerWidth, mobileSheet]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const rafId = window.requestAnimationFrame(() => updatePosition());
    return () => window.cancelAnimationFrame(rafId);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;

    const stackToken = {};
    openPopoverStack.push(stackToken);

    const handlePointerDown = (event) => {
      const target = event.target;
      const inAnchor = anchorRef?.current?.contains(target);
      const inContent = contentRef.current?.contains(target);
      const inNestedPopover =
        typeof target?.closest === 'function' &&
        Boolean(target.closest('[data-popover-nested="true"]')) &&
        !contentRef.current?.hasAttribute('data-popover-nested');
      if (!inAnchor && !inContent && !inNestedPopover) {
        onClose?.();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (openPopoverStack[openPopoverStack.length - 1] !== stackToken) return;
        event.stopPropagation();
        onClose?.();
      }
    };

    // Capture scroll events so nested scrolling containers (e.g. Modal body) reposition the portal
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      const idx = openPopoverStack.indexOf(stackToken);
      if (idx !== -1) openPopoverStack.splice(idx, 1);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, anchorRef, updatePosition]);

  const getContentProps = useCallback(
    (userProps = {}) => ({
      ...userProps,
      ref: contentRef,
      role: userProps.role || 'dialog',
      'data-state': 'open',
      'data-side': isMobile && mobileSheet ? 'bottom' : position.side,
      'aria-label': userProps['aria-label'] || ariaLabel,
      style:
        isMobile && mobileSheet
          ? userProps.style
          : {
              position: 'fixed',
              top: position.top,
              bottom: position.bottom,
              left: position.left,
              right: position.right,
              width: position.width,
              maxHeight: position.maxHeight,
              ...(userProps.style || {}),
            },
    }),
    [isMobile, mobileSheet, position, ariaLabel]
  );

  return {
    isMobile: isMobile && mobileSheet,
    position,
    getContentProps,
  };
}
