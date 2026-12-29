# Button (`common/Button`)

Library-ready Flat UI button primitive following the JB-learn `common/` component architecture.

## Anatomy

```text
<button data-variant data-size data-disabled data-loading aria-busy>
  [Spinner — optional, shown when loading={true}]
  {children}
</button>
```

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `variant` | `'primary' \| 'secondary' \| 'ghost' \| 'destructive' \| 'badge'` | `'primary'` | Visual style variant controlling color, border, and hover feedback. |
| `size` | `'badge' \| 'sm' \| 'md' \| 'lg' \| 'icon'` | `'md'` | Size preset controlling height, padding, font size, and radius. |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Native HTML button type attribute. |
| `disabled` | `boolean` | `false` | Disables interaction and applies disabled styling. |
| `loading` | `boolean` | `false` | Renders an inline spinner, sets `aria-busy="true"`, and prevents clicks. For `size="icon"`, replaces children with the spinner. |
| `className` | `string` | `''` | Extra utility classes appended to the root element. |
| `children` | `ReactNode` | — | Button label and/or icons. |

All remaining native `<button>` attributes (`onClick`, `onFocus`, `aria-*`, `data-*`, `form`, `tabIndex`, etc.) are forwarded via `Omit<ComponentPropsWithoutRef<'button'>, 'disabled'>`.

## Data Attributes

- `data-variant`: Active variant (`primary`, `secondary`, `ghost`, `destructive`, `badge`)
- `data-size`: Active size (`badge`, `sm`, `md`, `lg`, `icon`)
- `data-disabled`: Present (`"true"`) when `disabled` or `loading` is true
- `data-loading`: Present (`"true"`) when `loading` is true

## Accessibility

- Uses native `<button>` element with explicit `type="button"` default to prevent accidental form submits.
- Sets `aria-busy="true"` during `loading` and `aria-disabled="true"` when non-interactive.
- Spinner carries `aria-hidden="true"` so screen readers announce the button label cleanly.
- Visible focus ring via `focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700`.

## Usage

```jsx
import { Button } from '../components/common';

<Button variant="primary" size="sm" loading={saving}>
  Save changes
</Button>
```
