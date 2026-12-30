import { describe, it, expect } from 'vitest';
import { DEFAULT_SIZE, PILL_RADIO_SIZES } from '../src/constants.js';
import {
  normalizePillOptions,
  resolvePillRadioState,
  getNextEnabledPillIndex,
} from '../src/usePillRadioGroup.js';

describe('common/PillRadioGroup', () => {
  it('resolves default size and falls back safely on unknown size', () => {
    expect(resolvePillRadioState()).toEqual({
      size: DEFAULT_SIZE,
      isDisabled: false,
    });
    expect(resolvePillRadioState({ size: 'xl', disabled: true })).toEqual({
      size: DEFAULT_SIZE,
      isDisabled: true,
    });
    expect(PILL_RADIO_SIZES).toEqual(['xs', 'sm', 'md']);
  });

  it('normalizes primitive values and option objects cleanly', () => {
    const normalized = normalizePillOptions([
      'N5',
      {
        value: 'N3',
        label: 'JLPT N3',
        activeClassName: 'bg-sky-700',
        inactiveClassName: 'bg-sky-50',
      },
      { value: 'N1', label: 'N1', disabled: true },
    ]);

    expect(normalized).toEqual([
      {
        value: 'N5',
        label: 'N5',
        disabled: false,
        activeClassName: '',
        inactiveClassName: '',
      },
      {
        value: 'N3',
        label: 'JLPT N3',
        disabled: false,
        activeClassName: 'bg-sky-700',
        inactiveClassName: 'bg-sky-50',
      },
      {
        value: 'N1',
        label: 'N1',
        disabled: true,
        activeClassName: '',
        inactiveClassName: '',
      },
    ]);
  });

  it('navigates across enabled options and skips disabled items with wraparound', () => {
    const opts = normalizePillOptions([
      { value: 'N5', label: 'N5' },
      { value: 'N4', label: 'N4', disabled: true },
      { value: 'N3', label: 'N3' },
    ]);

    expect(getNextEnabledPillIndex(opts, 0, 1)).toBe(2);
    expect(getNextEnabledPillIndex(opts, 2, 1)).toBe(0);
    expect(getNextEnabledPillIndex(opts, 0, -1)).toBe(2);
  });
});
