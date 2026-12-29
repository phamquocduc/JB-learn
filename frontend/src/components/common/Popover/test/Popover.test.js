import { describe, it, expect } from 'vitest';
import { computePopoverPosition } from '../src/utils.js';

describe('computePopoverPosition', () => {
  const viewport = { width: 1200, height: 800 };
  const popoverSize = { width: 320, height: 320 };

  it('opens below when there is enough space underneath (no overlap)', () => {
    const anchorRect = { top: 100, bottom: 140, left: 200, right: 520, width: 320, height: 40 };
    const pos = computePopoverPosition({
      anchorRect,
      popoverSize,
      viewport,
      placement: 'bottom-start',
      matchTriggerWidth: true,
    });
    expect(pos.side).toBe('bottom');
    expect(pos.top).toBe(146);
    expect(pos.bottom).toBeUndefined();
    expect(pos.left).toBe(200);
    expect(pos.width).toBe(320);
  });

  it('auto-flips above using CSS bottom anchor when near bottom of viewport', () => {
    const anchorRect = { top: 680, bottom: 720, left: 200, right: 520, width: 320, height: 40 };
    const pos = computePopoverPosition({
      anchorRect,
      popoverSize: { width: 320, height: 120 },
      viewport,
      placement: 'bottom-start',
      sideOffset: 6,
    });
    expect(pos.side).toBe('top');
    expect(pos.top).toBeUndefined();
    expect(pos.bottom).toBe(800 - 680 + 6);
  });

  it('auto-places to the RIGHT when neither bottom nor top fits on a short viewport', () => {
    const anchorRect = { top: 200, bottom: 240, left: 300, right: 620, width: 320, height: 40 };
    const pos = computePopoverPosition({
      anchorRect,
      popoverSize: { width: 320, height: 360 },
      viewport: { width: 1280, height: 460 },
      placement: 'bottom-start',
      matchTriggerWidth: true,
      sideOffset: 6,
      viewportPadding: 12,
    });
    expect(pos.side).toBe('right');
    expect(pos.left).toBe(626);
    expect(pos.top).toBeGreaterThanOrEqual(12);
    expect(pos.top + 360).toBeLessThanOrEqual(460 - 12);
  });

  it('auto-places to the LEFT when neither vertical side fits and right side is crowded', () => {
    const anchorRect = { top: 200, bottom: 240, left: 780, right: 1100, width: 320, height: 40 };
    const pos = computePopoverPosition({
      anchorRect,
      popoverSize: { width: 320, height: 360 },
      viewport: { width: 1280, height: 460 },
      placement: 'bottom-start',
      matchTriggerWidth: true,
      sideOffset: 6,
      viewportPadding: 12,
    });
    expect(pos.side).toBe('left');
    expect(pos.right).toBe(1280 - 780 + 6);
    expect(pos.top).toBeGreaterThanOrEqual(12);
    expect(pos.top + 360).toBeLessThanOrEqual(460 - 12);
  });

  it('clamps horizontally inside viewport padding bounds', () => {
    const pos = computePopoverPosition({
      anchorRect: { top: 100, bottom: 140, left: 1050, right: 1180, width: 130, height: 40 },
      popoverSize,
      viewport,
      placement: 'bottom-start',
      viewportPadding: 12,
    });
    expect(pos.left).toBe(1200 - 12 - 320);
  });
});
