import { useCallback, useMemo } from 'react';
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  DEFAULT_SIZE,
  DEFAULT_VARIANT,
} from './constants.js';

/**
 * Resolve normalized variant, size, disabled, and loading state for a Button.
 * Kept pure for straightforward unit testing outside React rendering.
 *
 * @param {{ variant?: string, size?: string, disabled?: boolean, loading?: boolean }} params
 */
export function resolveButtonState({
  variant = DEFAULT_VARIANT,
  size = DEFAULT_SIZE,
  disabled = false,
  loading = false,
} = {}) {
  const resolvedVariant = BUTTON_VARIANTS.includes(variant) ? variant : DEFAULT_VARIANT;
  const resolvedSize = BUTTON_SIZES.includes(size) ? size : DEFAULT_SIZE;
  const isDisabled = Boolean(disabled || loading);

  return {
    variant: resolvedVariant,
    size: resolvedSize,
    isDisabled,
    isLoading: Boolean(loading),
  };
}

/**
 * Headless hook providing prop-getters and normalized state attributes for Button.
 *
 * @param {import('./types').ButtonProps} params
 */
export function useButton({
  variant = DEFAULT_VARIANT,
  size = DEFAULT_SIZE,
  type = 'button',
  disabled = false,
  loading = false,
  onClick,
}) {
  const state = useMemo(
    () => resolveButtonState({ variant, size, disabled, loading }),
    [variant, size, disabled, loading]
  );

  const handleClick = useCallback(
    (event) => {
      if (state.isDisabled) {
        event?.preventDefault?.();
        event?.stopPropagation?.();
        return;
      }
      onClick?.(event);
    },
    [state.isDisabled, onClick]
  );

  const getButtonProps = useCallback(
    (userProps = {}) => ({
      ...userProps,
      type,
      disabled: state.isDisabled,
      'aria-busy': state.isLoading || undefined,
      'aria-disabled': state.isDisabled || undefined,
      'data-variant': state.variant,
      'data-size': state.size,
      'data-disabled': state.isDisabled ? 'true' : undefined,
      'data-loading': state.isLoading ? 'true' : undefined,
      onClick: handleClick,
    }),
    [type, state.isDisabled, state.isLoading, state.variant, state.size, handleClick]
  );

  return {
    ...state,
    getButtonProps,
  };
}
