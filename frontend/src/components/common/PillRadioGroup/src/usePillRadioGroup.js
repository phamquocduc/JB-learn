import { useCallback, useMemo, useRef } from 'react';
import { DEFAULT_SIZE, PILL_RADIO_SIZES } from './constants.js';

/**
 * Normalize primitive and object options into a consistent pill option shape.
 * Kept pure for unit testing outside React rendering.
 *
 * @param {import('./types').PillRadioOption[]} rawOptions
 */
export function normalizePillOptions(rawOptions = []) {
  if (!Array.isArray(rawOptions)) return [];
  return rawOptions.map((opt) =>
    typeof opt === 'object' && opt !== null
      ? {
          value: opt.value ?? '',
          label: opt.label ?? String(opt.value ?? ''),
          disabled: Boolean(opt.disabled),
          activeClassName: opt.activeClassName || '',
          inactiveClassName: opt.inactiveClassName || '',
        }
      : {
          value: opt,
          label: String(opt),
          disabled: false,
          activeClassName: '',
          inactiveClassName: '',
        }
  );
}

/**
 * Resolve normalized size and group disabled state.
 *
 * @param {{ size?: string, disabled?: boolean }} params
 */
export function resolvePillRadioState({
  size = DEFAULT_SIZE,
  disabled = false,
} = {}) {
  return {
    size: PILL_RADIO_SIZES.includes(size) ? size : DEFAULT_SIZE,
    isDisabled: Boolean(disabled),
  };
}

/**
 * Find the next enabled option index wrapping around, or -1 if none enabled.
 */
export function getNextEnabledPillIndex(options, currentIndex, direction = 1) {
  if (!Array.isArray(options) || options.length === 0) return -1;
  const total = options.length;
  for (let step = 1; step <= total; step += 1) {
    const idx = (currentIndex + direction * step + total) % total;
    if (!options[idx]?.disabled) return idx;
  }
  return -1;
}

/**
 * Headless hook providing WAI-ARIA radiogroup attributes, roving focus, and prop-getters.
 *
 * @param {import('./types').PillRadioGroupProps} params
 */
export function usePillRadioGroup({
  options: rawOptions = [],
  value,
  onChange,
  size = DEFAULT_SIZE,
  disabled = false,
  ariaLabel,
  'aria-label': ariaLabelAttr,
}) {
  const optionRefs = useRef([]);
  const options = useMemo(() => normalizePillOptions(rawOptions), [rawOptions]);
  const state = useMemo(
    () => resolvePillRadioState({ size, disabled }),
    [size, disabled]
  );

  const selectedIndex = useMemo(
    () =>
      options.findIndex((opt) => String(opt.value ?? '') === String(value ?? '')),
    [options, value]
  );

  const firstEnabledIndex = useMemo(
    () => options.findIndex((opt) => !opt.disabled),
    [options]
  );

  const resolvedAriaLabel = ariaLabelAttr ?? ariaLabel;

  const focusOptionAt = useCallback((idx) => {
    const el = optionRefs.current[idx];
    if (el && typeof el.focus === 'function') {
      el.focus();
    }
  }, []);

  const handleOptionKeyDown = useCallback(
    (event, currentIdx) => {
      if (state.isDisabled) return;
      let direction = 0;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        direction = 1;
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        direction = -1;
      }
      if (!direction) return;

      event.preventDefault();
      const nextIdx = getNextEnabledPillIndex(options, currentIdx, direction);
      if (nextIdx >= 0) {
        onChange?.(options[nextIdx].value);
        focusOptionAt(nextIdx);
      }
    },
    [state.isDisabled, options, onChange, focusOptionAt]
  );

  const getGroupProps = useCallback(
    (userProps = {}) => ({
      ...userProps,
      role: 'radiogroup',
      'aria-label': resolvedAriaLabel,
      'aria-disabled': state.isDisabled || undefined,
      'data-size': state.size,
      'data-disabled': state.isDisabled ? 'true' : undefined,
    }),
    [resolvedAriaLabel, state.isDisabled, state.size]
  );

  const getOptionProps = useCallback(
    (option, index) => {
      const isChecked = String(value ?? '') === String(option.value ?? '');
      const optionDisabled = state.isDisabled || option.disabled;
      const isTabStop =
        !optionDisabled &&
        (selectedIndex >= 0
          ? index === selectedIndex
          : index === firstEnabledIndex);

      return {
        ref: (el) => {
          optionRefs.current[index] = el;
        },
        type: 'button',
        role: 'radio',
        'aria-checked': isChecked,
        disabled: optionDisabled,
        tabIndex: isTabStop ? 0 : -1,
        'data-size': state.size,
        'data-checked': isChecked ? 'true' : 'false',
        'data-disabled': optionDisabled ? 'true' : undefined,
        onClick: () => {
          if (optionDisabled) return;
          onChange?.(option.value);
        },
        onKeyDown: (event) => handleOptionKeyDown(event, index),
      };
    },
    [
      value,
      state.isDisabled,
      state.size,
      selectedIndex,
      firstEnabledIndex,
      onChange,
      handleOptionKeyDown,
    ]
  );

  return {
    options,
    ...state,
    getGroupProps,
    getOptionProps,
  };
}
