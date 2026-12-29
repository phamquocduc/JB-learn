import { describe, it, expect } from 'vitest';
import {
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  DEFAULT_SIZE,
  DEFAULT_VARIANT,
} from '../src/constants.js';
import { resolveButtonState } from '../src/useButton.js';

describe('common/Button', () => {
  it('resolves defaults when no options are provided', () => {
    const state = resolveButtonState();
    expect(state.variant).toBe(DEFAULT_VARIANT);
    expect(state.size).toBe(DEFAULT_SIZE);
    expect(state.isDisabled).toBe(false);
    expect(state.isLoading).toBe(false);
  });

  it('falls back safely for unknown variant and size values', () => {
    const state = resolveButtonState({ variant: 'unknown', size: 'giant' });
    expect(state.variant).toBe(DEFAULT_VARIANT);
    expect(state.size).toBe(DEFAULT_SIZE);
  });

  it('disables interaction while loading is true', () => {
    const state = resolveButtonState({ loading: true, disabled: false });
    expect(state.isLoading).toBe(true);
    expect(state.isDisabled).toBe(true);
  });

  it('exposes all supported variants and sizes', () => {
    expect(BUTTON_VARIANTS).toEqual([
      'primary',
      'secondary',
      'ghost',
      'destructive',
      'badge',
    ]);
    expect(BUTTON_SIZES).toEqual(['badge', 'sm', 'md', 'lg', 'icon']);
  });
});
