import { useState, useRef, useMemo, useCallback } from 'react';
import { DEFAULT_LABELS, DEFAULT_HOUR, DEFAULT_MINUTE } from './constants.js';
import {
  buildMonthGrid,
  clampNumber,
  formatDisplay,
  isSameDay,
  parseDateValue,
  toLocalDateTimeString,
} from './utils.js';

/**
 * Custom headless hook encapsulating all DateTimePicker state, memoized handlers,
 * calendar navigation, time selection, preset shortcuts, Escape/outside dismissal,
 * and prop-getters (`getRootProps`, `getTriggerProps`, `getDialogProps`, `getDayCellProps`).
 *
 * @param {import('./types').DateTimePickerProps} options
 */
export function useDateTimePicker({
  id,
  value,
  onChange,
  placeholder,
  disabled = false,
  labels: customLabels,
  ariaLabel,
  'aria-label': ariaLabelAttr,
  onClick,
}) {
  const labels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...(customLabels || {}) }),
    [customLabels]
  );

  const selectedDate = useMemo(() => parseDateValue(value), [value]);
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() =>
    (selectedDate || new Date()).getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(() =>
    (selectedDate || new Date()).getMonth()
  );

  const containerRef = useRef(null);

  const today = useMemo(() => new Date(), []);
  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const hours = selectedDate ? selectedDate.getHours() : DEFAULT_HOUR;
  const minutes = selectedDate ? selectedDate.getMinutes() : DEFAULT_MINUTE;
  const displayText = useMemo(
    () => (selectedDate ? formatDisplay(selectedDate) : ''),
    [selectedDate]
  );
  const monthLabel = useMemo(
    () => `${labels.monthNames[viewMonth]} ${viewYear}`,
    [labels.monthNames, viewMonth, viewYear]
  );

  const emitDate = useCallback(
    (nextDate) => {
      onChange?.(nextDate ? toLocalDateTimeString(nextDate) : '');
    },
    [onChange]
  );

  const toggleOpen = useCallback(() => {
    if (disabled) return;
    const anchor = selectedDate || new Date();
    setViewYear(anchor.getFullYear());
    setViewMonth(anchor.getMonth());
    setIsOpen((prev) => !prev);
  }, [disabled, selectedDate]);

  const close = useCallback(() => setIsOpen(false), []);

  const shiftMonth = useCallback(
    (delta) => {
      const next = new Date(viewYear, viewMonth + delta, 1);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    },
    [viewYear, viewMonth]
  );

  const selectDay = useCallback(
    (dayDate) => {
      const next = new Date(
        dayDate.getFullYear(),
        dayDate.getMonth(),
        dayDate.getDate(),
        hours,
        minutes,
        0,
        0
      );
      emitDate(next);
    },
    [hours, minutes, emitDate]
  );

  const updateTime = useCallback(
    (nextHour, nextMinute) => {
      const base =
        selectedDate || new Date(viewYear, viewMonth, today.getDate());
      const next = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate(),
        clampNumber(nextHour, 0, 23),
        clampNumber(nextMinute, 0, 59),
        0,
        0
      );
      emitDate(next);
    },
    [selectedDate, viewYear, viewMonth, today, emitDate]
  );

  const applyPreset = useCallback(
    (offsetHours) => {
      const target = new Date();
      target.setHours(
        target.getHours() + offsetHours,
        target.getMinutes(),
        0,
        0
      );
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
      emitDate(target);
    },
    [emitDate]
  );

  const selectToday = useCallback(() => {
    const now = new Date();
    now.setSeconds(0, 0);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    emitDate(now);
  }, [emitDate]);

  const clearValue = useCallback(() => emitDate(null), [emitDate]);

  const stateAttr = isOpen ? 'open' : 'closed';

  const getRootProps = useCallback(
    () => ({
      ref: containerRef,
      'data-state': stateAttr,
      'data-disabled': disabled ? '' : undefined,
      'data-dropdown-open': isOpen ? 'true' : undefined,
    }),
    [stateAttr, disabled, isOpen]
  );

  const getTriggerProps = useCallback(
    (userProps = {}) => ({
      ...userProps,
      id,
      type: 'button',
      disabled,
      'data-state': stateAttr,
      'data-placeholder': !displayText ? '' : undefined,
      'data-disabled': disabled ? '' : undefined,
      'aria-haspopup': 'dialog',
      'aria-expanded': isOpen,
      'aria-label': ariaLabelAttr || ariaLabel || placeholder || labels.placeholder,
      onClick: (event) => {
        toggleOpen();
        onClick?.(event);
        userProps.onClick?.(event);
      },
    }),
    [
      id,
      disabled,
      stateAttr,
      displayText,
      isOpen,
      ariaLabelAttr,
      ariaLabel,
      placeholder,
      labels.placeholder,
      toggleOpen,
      onClick,
    ]
  );

  const getDialogProps = useCallback(
    () => ({
      role: 'dialog',
      'data-state': 'open',
      'aria-label': monthLabel,
    }),
    [monthLabel]
  );

  const getDayCellProps = useCallback(
    ({ date, inCurrentMonth }) => {
      const isSelected = isSameDay(date, selectedDate);
      const isTodayCell = isSameDay(date, today);
      return {
        type: 'button',
        'data-selected': isSelected ? '' : undefined,
        'data-today': isTodayCell ? '' : undefined,
        'data-outside-month': !inCurrentMonth ? '' : undefined,
        'aria-pressed': isSelected,
        onClick: () => selectDay(date),
      };
    },
    [selectedDate, today, selectDay]
  );

  return {
    containerRef,
    labels,
    isOpen,
    monthCells,
    hours,
    minutes,
    displayText,
    placeholderText: displayText || placeholder || labels.placeholder,
    monthLabel,
    close,
    shiftMonth,
    updateTime,
    applyPreset,
    selectToday,
    clearValue,
    getRootProps,
    getTriggerProps,
    getDialogProps,
    getDayCellProps,
  };
}
