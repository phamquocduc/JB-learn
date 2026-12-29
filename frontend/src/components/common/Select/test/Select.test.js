import { describe, it, expect } from 'vitest';
import {
  findSelectedOption,
  getNextEnabledIndex,
  normalizeOptions,
} from '../src/utils.js';

describe('Select utils', () => {
  it('normalizeOptions() supports primitives and objects', () => {
    const result = normalizeOptions(['N5', { value: 3, label: 'N3' }, { value: 1, label: 'N1', disabled: true }]);
    expect(result).toEqual([
      { value: 'N5', label: 'N5', disabled: false },
      { value: 3, label: 'N3', disabled: false },
      { value: 1, label: 'N1', disabled: true },
    ]);
  });

  it('findSelectedOption() matches numeric and string values cleanly', () => {
    const opts = normalizeOptions([
      { value: 9, label: '09' },
      { value: 18, label: '18' },
    ]);
    expect(findSelectedOption(opts, '18')).toEqual({
      value: 18,
      label: '18',
      disabled: false,
    });
    expect(findSelectedOption(opts, 99)).toBeNull();
  });

  it('getNextEnabledIndex() skips disabled options and wraps around', () => {
    const opts = [
      { value: 0, label: '0', disabled: false },
      { value: 1, label: '1', disabled: true },
      { value: 2, label: '2', disabled: false },
    ];
    expect(getNextEnabledIndex(opts, 0, 1)).toBe(2);
    expect(getNextEnabledIndex(opts, 2, 1)).toBe(0);
    expect(getNextEnabledIndex(opts, 0, -1)).toBe(2);
  });
});
