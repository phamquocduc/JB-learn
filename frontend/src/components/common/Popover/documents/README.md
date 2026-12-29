# Popover

Collision-aware floating surface rendered through `document.body` Portal (never clipped by `overflow-y-auto` ancestors such as `Modal`). Supports auto-flip (`top` / `bottom`), horizontal viewport clamping, `matchTriggerWidth`, scroll/resize repositioning, and optional Mobile Bottom Sheet layout.

## Props

Extends `Omit<ComponentPropsWithoutRef<'div'>, 'children'>`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` | `boolean` | `false` | Controls whether the portal surface is mounted. |
| `onClose` | `() => void` | `undefined` | Called on `Escape` or outside click (excluding anchor & content). |
| `anchorRef` | `RefObject<HTMLElement \| null>` | required | Reference to the trigger/anchor DOM element. |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end'` | `'bottom-start'` | Preferred side and horizontal alignment. |
| `sideOffset` | `number` | `6` | Gap in pixels between anchor and surface. |
| `viewportPadding` | `number` | `12` | Minimum safe margin from viewport edges. |
| `matchTriggerWidth` | `boolean` | `false` | Locks popover width to the anchor element width. |
| `mobileSheet` | `boolean` | `true` | Displays as a Bottom Sheet below `640px`. |
| `ariaLabel` | `string` | `undefined` | Accessible label for `role="dialog"`. |

## Data Attributes

| Element | Attribute | Values |
|---|---|---|
| Floating surface | `data-state` | `'open'` |
| Floating surface | `data-side` | `'top' \| 'bottom'` |

## Interactions

- `Escape` closes the popover and calls `stopPropagation()` so parent modals remain open.
- Clicking outside both `anchorRef` and the portal content closes the popover.
- Scrolls inside nested containers (`capture: true`) and window resizes recompute coordinates live.
