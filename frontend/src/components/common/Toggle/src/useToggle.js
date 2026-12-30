import { useCallback, useMemo } from 'react';
import { DEFAULT_SIZE, TOGGLE_SIZES } from './constants.js';

/**
 * Resolve normalized size, checked, and disabled state for a Toggle switch.
 * Kept pure for straightforward unit testing outside React rendering.
 *
 * @param {{ checked?: boolean, size?: string, disabled?: boolean }} params
 */
export function resolveToggleState({
  checked = false,
  size = DEFAULT_SIZE,
  disabled = false,
} = {}) {
  const resolvedSize = TOGGLE_SIZES.includes(size) ? size : DEFAULT_SIZE;
  return {
    checked: Boolean(checked),
    size: resolvedSize,
    isDisabled: Boolean(disabled),
  };
}

/**
 * Headless hook providing prop-getters and ARIA/data-* attributes for Toggle.
 *
 * @param {import('./types').ToggleProps} params
 */
export function useToggle({
  checked = false,
  onChange,
  size = DEFAULT_SIZE,
  disabled = false,
  ariaLabel,
  'aria-label': ariaLabelAttr,
}) {
  const state = useMemo(
    () => resolveToggleState({ checked, size, disabled }),
    [checked, size, disabled]
  );

  const handleClick = useCallback(
    (event) => {
      if (state.isDisabled) {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        return;
      }
      onChange?.(!state.checked, event);
    },
    [state.isDisabled, state.checked, onChange]
  );

  const getToggleProps = useCallback(
    (userProps = {}) => ({
      ...userProps,
      type: 'button',
      role: 'switch',
      disabled: state.isDisabled,
      'aria-checked': state.checked,
      'aria-disabled': state.isDisabled || undefined,
      'aria-label': ariaLabelAttr ?? ariaLabel,
      'data-checked': state.checked ? 'true' : 'false',
      'data-size': state.size,
      'data-disabled': state.isDisabled ? 'true' : undefined,
      onClick: handleClick,
    }),
    [state.isDisabled, state.checked, state.size, ariaLabel, ariaLabelAttr, handleClick]
  );

  return {
    ...state,
    getToggleProps,
  };
}
