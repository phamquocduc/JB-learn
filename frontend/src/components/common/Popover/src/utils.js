import { DEFAULT_SIDE_OFFSET, DEFAULT_VIEWPORT_PADDING } from './constants.js';

/**
 * Computes collision-aware fixed coordinates for a floating popover across ALL 4 sides
 * (`bottom`, `top`, `right`, `left`) so the popover automatically moves to whichever side
 * fits without overlapping its trigger or clipping outside the viewport.
 *
 * Strategy:
 * 1. Check preferred vertical side (`bottom`/`top`) and its opposite vertical side.
 * 2. If neither vertical side fits full height, evaluate `right` and `left` horizontal sides.
 * 3. If a horizontal side fits the popover width, render beside the trigger and clamp `top`
 *    into `[viewportPadding, viewport.height - viewportPadding - effectiveHeight]`.
 * 4. If none of the 4 sides fits completely, pick the side with the most available room and
 *    constrain `maxHeight` / `maxWidth` with internal scroll.
 */
export function computePopoverPosition({
  anchorRect,
  popoverSize,
  viewport,
  placement = 'bottom-start',
  sideOffset = DEFAULT_SIDE_OFFSET,
  viewportPadding = DEFAULT_VIEWPORT_PADDING,
  matchTriggerWidth = false,
}) {
  const [preferredSide, align = 'start'] = String(placement).split('-');
  const maxUsableWidth = Math.max(0, viewport.width - viewportPadding * 2);
  const maxUsableHeight = Math.max(120, viewport.height - viewportPadding * 2);

  const naturalWidth = popoverSize.width > 0 ? popoverSize.width : anchorRect.width;
  const verticalWidth = matchTriggerWidth
    ? Math.max(0, Math.min(anchorRect.width, maxUsableWidth))
    : Math.min(naturalWidth, maxUsableWidth);
  const horizontalWidth = Math.min(naturalWidth, maxUsableWidth);

  const spaceBelow = Math.max(
    0,
    viewport.height - anchorRect.bottom - sideOffset - viewportPadding
  );
  const spaceAbove = Math.max(0, anchorRect.top - sideOffset - viewportPadding);
  const spaceRight = Math.max(
    0,
    viewport.width - anchorRect.right - sideOffset - viewportPadding
  );
  const spaceLeft = Math.max(0, anchorRect.left - sideOffset - viewportPadding);

  const fitsBelow = popoverSize.height <= spaceBelow;
  const fitsAbove = popoverSize.height <= spaceAbove;
  const fitsRight = horizontalWidth <= spaceRight;
  const fitsLeft = horizontalWidth <= spaceLeft;

  let side;
  if (preferredSide === 'top') {
    if (fitsAbove) side = 'top';
    else if (fitsBelow) side = 'bottom';
    else if (fitsRight && spaceRight >= spaceLeft) side = 'right';
    else if (fitsLeft) side = 'left';
    else side = spaceAbove >= spaceBelow ? 'top' : 'bottom';
  } else if (preferredSide === 'right') {
    if (fitsRight) side = 'right';
    else if (fitsLeft) side = 'left';
    else if (fitsBelow && spaceBelow >= spaceAbove) side = 'bottom';
    else if (fitsAbove) side = 'top';
    else side = spaceRight >= spaceLeft ? 'right' : 'left';
  } else if (preferredSide === 'left') {
    if (fitsLeft) side = 'left';
    else if (fitsRight) side = 'right';
    else if (fitsBelow && spaceBelow >= spaceAbove) side = 'bottom';
    else if (fitsAbove) side = 'top';
    else side = spaceLeft >= spaceRight ? 'left' : 'right';
  } else {
    // Default preferredSide: 'bottom'
    if (fitsBelow) side = 'bottom';
    else if (fitsAbove) side = 'top';
    else if (fitsRight && spaceRight >= spaceLeft) side = 'right';
    else if (fitsLeft) side = 'left';
    else side = spaceBelow >= spaceAbove ? 'bottom' : 'top';
  }

  // Horizontal placement ('left' / 'right'): sits beside the trigger with full viewport height
  if (side === 'right' || side === 'left') {
    const renderedHeight = Math.min(popoverSize.height, maxUsableHeight);
    const centeredTop = anchorRect.top + anchorRect.height / 2 - renderedHeight / 2;
    const clampedTop = Math.max(
      viewportPadding,
      Math.min(centeredTop, viewport.height - viewportPadding - renderedHeight)
    );
    const left =
      side === 'right' ? Math.round(anchorRect.right + sideOffset) : undefined;
    const right =
      side === 'left'
        ? Math.round(viewport.width - anchorRect.left + sideOffset)
        : undefined;

    return {
      side,
      align,
      top: Math.round(clampedTop),
      bottom: undefined,
      left,
      right,
      width: Math.round(horizontalWidth),
      maxHeight: Math.round(maxUsableHeight),
    };
  }

  // Vertical placement ('bottom' / 'top'): locked flush at sideOffset from anchor
  const availableHeight = Math.max(
    120,
    side === 'bottom' ? spaceBelow : spaceAbove
  );
  const top =
    side === 'bottom' ? Math.round(anchorRect.bottom + sideOffset) : undefined;
  const bottom =
    side === 'top'
      ? Math.round(viewport.height - anchorRect.top + sideOffset)
      : undefined;

  let left = align === 'end' ? anchorRect.right - verticalWidth : anchorRect.left;
  const maxLeft = Math.max(
    viewportPadding,
    viewport.width - viewportPadding - verticalWidth
  );
  left = Math.max(viewportPadding, Math.min(left, maxLeft));

  return {
    side,
    align,
    top,
    bottom,
    left: Math.round(left),
    right: undefined,
    width: matchTriggerWidth ? Math.round(verticalWidth) : undefined,
    maxHeight: Math.round(availableHeight),
  };
}
