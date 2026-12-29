import { describe, it, expect } from 'vitest';
import {
  buildMonthGrid,
  clampNumber,
  formatDisplay,
  isSameDay,
  pad,
  parseDateValue,
  toLocalDateTimeString,
} from '../src/utils.js';

describe('DateTimePicker utils', () => {
  it('pad() formats single-digit numbers with leading zero', () => {
    expect(pad(0)).toBe('00');
    expect(pad(5)).toBe('05');
    expect(pad(12)).toBe('12');
  });

  it('clampNumber() restricts invalid or out-of-range inputs', () => {
    expect(clampNumber(-3, 0, 23)).toBe(0);
    expect(clampNumber(29, 0, 23)).toBe(23);
    expect(clampNumber(14.8, 0, 23)).toBe(14);
    expect(clampNumber('abc', 0, 59)).toBe(0);
  });

  it('parseDateValue() handles valid Date, ISO strings, empty, and invalid values', () => {
    expect(parseDateValue(null)).toBeNull();
    expect(parseDateValue('')).toBeNull();
    expect(parseDateValue('not-a-date')).toBeNull();
    expect(parseDateValue(new Date('invalid'))).toBeNull();

    const parsed = parseDateValue('2026-12-28T14:05');
    expect(parsed).toBeInstanceOf(Date);
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(11);
    expect(parsed.getDate()).toBe(28);
    expect(parsed.getHours()).toBe(14);
    expect(parsed.getMinutes()).toBe(5);
  });

  it('toLocalDateTimeString() and formatDisplay() format consistently', () => {
    const dt = new Date(2026, 0, 5, 8, 7);
    expect(toLocalDateTimeString(dt)).toBe('2026-01-05T08:07');
    expect(formatDisplay(dt)).toBe('05/01/2026 08:07');
    expect(toLocalDateTimeString(null)).toBe('');
    expect(formatDisplay(new Date('bad'))).toBe('');
  });

  it('isSameDay() compares calendar year/month/day ignoring time', () => {
    const a = new Date(2026, 11, 28, 8, 0);
    const b = new Date(2026, 11, 28, 23, 59);
    const c = new Date(2026, 11, 29, 0, 0);
    expect(isSameDay(a, b)).toBe(true);
    expect(isSameDay(a, c)).toBe(false);
    expect(isSameDay(a, null)).toBe(false);
  });

  it('buildMonthGrid() always returns 42 cells starting on Monday', () => {
    const grid = buildMonthGrid(2026, 11);
    expect(grid).toHaveLength(42);
    expect(grid[0].date.getDay()).toBe(1);
    const inMonth = grid.filter((cell) => cell.inCurrentMonth);
    expect(inMonth).toHaveLength(31);
  });

  it('buildMonthGrid() handles leap-year February (2024)', () => {
    const grid = buildMonthGrid(2024, 1);
    const inMonth = grid.filter((cell) => cell.inCurrentMonth);
    expect(inMonth).toHaveLength(29);
  });
});
