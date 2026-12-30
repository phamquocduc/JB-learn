# PillRadioGroup (`common/PillRadioGroup`)

Library-ready Flat UI pill radio selector following the JB-learn `common/` component architecture.

## Anatomy

```text
<div role="radiogroup" data-size data-disabled>
  <button role="radio" aria-checked data-size data-checked data-disabled>
    {option.label}
  </button>
  ...
</div>
```

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `options` | `PillRadioOption[]` | `[]` | Primitive values (`string \| number`) or option objects `{ value, label, disabled?, activeClassName?, inactiveClassName? }`. |
| `value` | `string \| number \| null` | `undefined` | Currently selected option value. |
| `onChange` | `(value: string \| number) => void` | `undefined` | Callback invoked when an enabled pill option is selected. |
| `size` | `'xs' \| 'sm' \| 'md'` | `'sm'` | Size preset controlling pill height, horizontal padding, and text size. |
| `ariaLabel` | `string` | `undefined` | Accessible label for the `radiogroup` container (also supports `aria-label`). |
| `disabled` | `boolean` | `false` | Disables interaction across the entire group. |
| `className` | `string` | `''` | Additional utility classes appended to the container. |

All remaining `<div>` attributes (`id`, `aria-*`, `data-*`, etc.) are forwarded to the root `radiogroup` element.

## Data Attributes

- `data-size`: Active size preset (`xs`, `sm`, `md`) on both container and each pill button.
- `data-checked`: `"true"` on the active pill button, `"false"` on inactive pills.
- `data-disabled`: Present (`"true"`) when the group or individual pill is disabled.

## Accessibility & Keyboard

- Implements WAI-ARIA `role="radiogroup"` with `role="radio"` and `aria-checked`.
- Uses roving `tabIndex` (`0` on the selected option or first enabled option, `-1` on others).
- Pressing `ArrowRight` / `ArrowDown` moves selection and focus to the next enabled pill (wrapping around); `ArrowLeft` / `ArrowUp` moves to the previous enabled pill.
- Visible focus ring via `focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700`.

## Usage

```jsx
import { PillRadioGroup } from '../components/common';
import { JLPT_PILL_OPTIONS } from '../constants/cards';

<PillRadioGroup
  size="sm"
  ariaLabel="JLPT Level"
  value={level}
  onChange={setLevel}
  options={JLPT_PILL_OPTIONS}
/>
```
