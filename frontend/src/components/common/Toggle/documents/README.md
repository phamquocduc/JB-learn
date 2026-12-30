# Toggle (`common/Toggle`)

Library-ready Flat UI switch primitive following the JB-learn `common/` component architecture.

## Anatomy

```text
<label> (optional when `label` is provided)
  <button role="switch" aria-checked data-checked data-size data-disabled>
    <span data-checked data-size aria-hidden="true" />  (thumb)
  </button>
  <span>{label}</span>
</label>
```

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `checked` | `boolean` | `false` | Controlled on/off state of the switch. |
| `onChange` | `(checked: boolean, event) => void` | — | Fired when toggled while enabled. |
| `label` | `ReactNode` | — | Optional label rendered beside the switch. |
| `ariaLabel` | `string` | — | Accessible name forwarded to `aria-label`. |
| `size` | `'sm' \| 'md'` | `'sm'` | Track and thumb dimensions. |
| `disabled` | `boolean` | `false` | Disables interaction and applies disabled styling. |
| `className` | `string` | `''` | Extra utility classes appended to the root element. |

## Data Attributes

- `data-checked`: `"true"` when checked, `"false"` otherwise.
- `data-size`: Active size (`sm`, `md`).
- `data-disabled`: Present (`"true"`) when disabled.

## Accessibility

- Uses native `<button type="button" role="switch" aria-checked={checked}>`.
- Active track uses semantic `--color-primary` tokens (`bg-primary`, `hover:bg-primary-hover`, `active:bg-primary-active`).
- Visible focus ring via `focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700`.

## Usage

```jsx
import { Toggle } from '../components/common';

<Toggle
  checked={showFurigana}
  onChange={setShowFurigana}
  label="Furigana"
  ariaLabel="Bật hoặc tắt hiển thị Furigana"
/>
```
