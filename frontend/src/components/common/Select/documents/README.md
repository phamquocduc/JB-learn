# Select

Library-ready Flat UI dropdown select built on top of `common/Popover`. Replaces native OS `<select>` menus with a crisp, portal-rendered, keyboard-accessible listbox.

## Props

Extends `Omit<ComponentPropsWithoutRef<'button'>, 'value' | 'onChange' | 'type' | 'children' | 'defaultValue'>`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `string \| number \| null` | `undefined` | Selected option value. |
| `onChange` | `(value: string \| number) => void` | `undefined` | Called when an option is selected. |
| `options` | `Array<SelectOption \| string \| number>` | `[]` | Selectable items. |
| `placeholder` | `string` | `''` | Text shown when no option matches `value`. |
| `size` | `'sm' \| 'md'` | `'md'` | Compact or standard trigger height. |
| `placement` | `'bottom-start' \| 'bottom-end' \| 'top-start' \| 'top-end'` | `'bottom-start'` | Preferred popover side. |
| `mobileSheet` | `boolean` | `true` | Displays as Bottom Sheet below `640px`. |
| `zIndexClass` | `string` | `undefined` | Optional Tailwind z-index utility for nested popovers. |

## Keyboard Interactions

- `ArrowDown` / `ArrowUp` cycles through enabled options.
- `Enter` / `Space` toggles the listbox.
- `Escape` closes only the Select popover without dismissing a parent dialog/popover.
