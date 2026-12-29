# DateTimePicker

Library-ready, zero-external-datepicker Flat UI component for selecting a local date and 24-hour time. Designed to stay decoupled from app-specific i18n or business logic so it can be extracted cleanly into a shared Design System package.

## Anatomy

1. **Trigger Button** — Displays formatted value (`dd/MM/yyyy HH:mm`) or placeholder alongside a `CalendarDaysIcon`.
2. **Surface** — Popover (`w-[296px]`, `rounded-surface`, `shadow-sm`) on `>= 640px`, Bottom Sheet (`rounded-t-surface`) with opacity backdrop on `< 640px`.
3. **Header** — Current month/year label (`tabular-nums`) and previous/next month buttons (plus mobile close button).
4. **Preset Bar** *(optional)* — Quick-offset pills (e.g., `+24h`, `+7d`, `+30d`).
5. **Calendar Grid** — Monday-first 6-week (`42`-cell) grid with selected, today, in-month, and adjacent-month states.
6. **Time Row** — Compact 24-hour `select` controls for Hour (`00–23`) and Minute (`00–59`).
7. **Footer** — `Clear`, `Today`, and `Done` actions.

## Props

Extends `Omit<ComponentPropsWithoutRef<'button'>, 'value' | 'onChange' | 'type' | 'children' | 'defaultValue'>`, so all native `<button>` attributes and event handlers (`name`, `tabIndex`, `autoFocus`, `onFocus`, `onBlur`, `data-*`, `aria-*`, `disabled`, `id`, ...) are forwarded to the trigger element.

| Prop | Type | Default | Description |
|---|---|---|---|
| `id` | `string` | `undefined` | Optional HTML `id` passed to the trigger button (for `<label htmlFor>`). |
| `value` | `string \| Date \| null` | `undefined` | Controlled value (`YYYY-MM-DDTHH:mm`, ISO string, or `Date`). |
| `onChange` | `(value: string) => void` | `undefined` | Emits local `YYYY-MM-DDTHH:mm` string, or `''` when cleared. |
| `placeholder` | `string` | `labels.placeholder` | Placeholder displayed when no date is selected. |
| `disabled` | `boolean` | `false` | Disables the trigger button and prevents opening. |
| `className` | `string` | `''` | Extra CSS classes applied to the root wrapper. |
| `labels` | `Partial<DateTimePickerLabels>` | `DEFAULT_LABELS` | Localization overrides for all UI strings, month names, and weekdays. |
| `presets` | `Array<{ label: string, offsetHours: number }>` | `[]` | Quick relative time offset buttons rendered above the calendar grid. |
| `ariaLabel` | `string` | `placeholder` | Accessible label for the trigger button. |

### `DateTimePickerLabels`

| Key | Default |
|---|---|
| `placeholder` | `'dd/mm/yyyy hh:mm'` |
| `today` | `'Today'` |
| `clear` | `'Clear'` |
| `done` | `'Done'` |
| `time` | `'Time'` |
| `prevMonth` | `'Previous month'` |
| `nextMonth` | `'Next month'` |
| `close` | `'Close'` |
| `hourLabel` | `'Hour'` |
| `minuteLabel` | `'Minute'` |
| `monthNames` | `['January', ..., 'December']` |
| `weekdays` | `['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']` |

## Accessibility & Attributes

- Wrapper sets `data-dropdown-open="true"` while open so parent `Modal` components do not swallow `Escape` key dismissal.
- Trigger button uses `type="button"`, `aria-haspopup="dialog"`, `aria-expanded={isOpen}`, and `aria-label`.
- Popup surface uses `role="dialog"` and `aria-label={monthLabel}`.
- Time selectors include explicit `aria-label` (`labels.hourLabel`, `labels.minuteLabel`).

## Data Attributes

| Element | Attribute | Values |
|---|---|---|
| Root wrapper | `data-state` | `'open' \| 'closed'` |
| Root wrapper | `data-disabled` | Present when disabled |
| Root wrapper | `data-dropdown-open` | `'true'` while open (coordinates with parent `Modal`) |
| Trigger button | `data-state` | `'open' \| 'closed'` |
| Trigger button | `data-placeholder` | Present when no value is selected |
| Trigger button | `data-disabled` | Present when disabled |
| Dialog surface | `data-state` | `'open'` |
| Day cell button | `data-selected` | Present on active date (`aria-pressed="true"`) |
| Day cell button | `data-today` | Present on current day |
| Day cell button | `data-outside-month` | Present on adjacent-month filler days |

## Keyboard & Pointer Interactions

- `Escape` closes the popup without propagating to parent dialogs.
- Clicking outside the component container closes the popup.
- Clicking a day cell updates the date while preserving the active hour/minute.

## Design Tokens Used

- **Radius:** `rounded-control` (`10px`) for trigger/day cells/time selects, `rounded-surface` (`16px`) for surface, `rounded-full` for nav/preset/footer buttons.
- **Colors:** `bg-white`, `bg-slate-50`, `border-slate-200`, `bg-sky-700` (selected), `bg-sky-50 border-sky-200 text-sky-700` (today).
- **Elevation:** Flat trigger (`shadow-none`); minimal `shadow-sm` only on the floating surface.
- **Typography:** `tabular-nums` on display value, month label, day numbers, and time selects.

## Usage

```jsx
import { useState } from 'react';
import { DateTimePicker } from '@/components/common';

export function Example() {
  const [expiresAt, setExpiresAt] = useState('');
  return (
    <DateTimePicker
      id="expires-at"
      value={expiresAt}
      onChange={setExpiresAt}
      presets={[
        { label: '+24h', offsetHours: 24 },
        { label: '+7d', offsetHours: 24 * 7 },
      ]}
    />
  );
}
```
