import { describe, it, expect } from 'vitest';
import { DEFAULT_SIZE, TOGGLE_SIZES } from '../src/constants.js';
import { resolveToggleState } from '../src/useToggle.js';

describe('common/Toggle', () => {
  it('resolves default state and falls back safely on unknown size', () => {
    expect(resolveToggleState()).toEqual({
      checked: false,
      size: DEFAULT_SIZE,
      isDisabled: false,
    });
    expect(resolveToggleState({ checked: true, size: 'xl', disabled: true })).toEqual({
      checked: true,
      size: DEFAULT_SIZE,
      isDisabled: true,
    });
    expect(TOGGLE_SIZES).toEqual(['sm', 'md']);
  });

  it('preserves valid size presets and boolean coercion', () => {
    expect(resolveToggleState({ checked: 1, size: 'md', disabled: 0 })).toEqual({
      checked: true,
      size: 'md',
      isDisabled: false,
    });
  });
});
