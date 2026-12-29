import React, { memo } from 'react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import Popover from '../../Popover';
import { useDateTimePicker } from './useDateTimePicker.js';
import CalendarHeader from './components/CalendarHeader.jsx';
import CalendarPresets from './components/CalendarPresets.jsx';
import CalendarGrid from './components/CalendarGrid.jsx';
import TimeSelector from './components/TimeSelector.jsx';
import CalendarFooter from './components/CalendarFooter.jsx';

/**
 * Library-ready Flat UI DateTimePicker (zero external datepicker dependencies).
 * Pure composition layer delegating state/prop-getters to `useDateTimePicker`
 * and rendering focused subcomponents inside a collision-aware `Popover`.
 *
 * @param {import('./types').DateTimePickerProps} props
 */
function DateTimePickerComponent({
  id,
  value,
  onChange,
  placeholder,
  disabled = false,
  className = '',
  labels: customLabels,
  presets = [],
  ariaLabel,
  onClick,
  'aria-label': ariaLabelAttr,
  ...rest
}) {
  const {
    containerRef,
    labels,
    isOpen,
    monthCells,
    hours,
    minutes,
    placeholderText,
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
  } = useDateTimePicker({
    id,
    value,
    onChange,
    placeholder,
    disabled,
    labels: customLabels,
    ariaLabel,
    'aria-label': ariaLabelAttr,
    onClick,
  });

  return (
    <div {...getRootProps()} className={`relative w-full ${className}`.trim()}>
      <button
        {...getTriggerProps(rest)}
        className="w-full min-h-10 px-3.5 py-2 rounded-control border border-slate-200 bg-white text-slate-900 data-[placeholder]:text-slate-400 hover:border-slate-300 focus:border-sky-700 data-[state=open]:border-sky-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 text-sm flex items-center justify-between gap-2 transition-colors duration-150 data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed"
      >
        <span className="truncate tabular-nums">{placeholderText}</span>
        <CalendarDaysIcon
          className="w-4 h-4 text-slate-500 shrink-0"
          aria-hidden="true"
        />
      </button>

      <Popover
        {...getDialogProps()}
        open={isOpen}
        onClose={close}
        anchorRef={containerRef}
        placement="bottom-start"
        matchTriggerWidth
        mobileSheet
        className="p-2.5"
      >
        <CalendarHeader
          monthLabel={monthLabel}
          labels={labels}
          onShiftMonth={shiftMonth}
          onClose={close}
        />
        <CalendarPresets presets={presets} onSelectPreset={applyPreset} />
        <CalendarGrid
          weekdays={labels.weekdays}
          monthCells={monthCells}
          getDayCellProps={getDayCellProps}
        />
        <TimeSelector
          hours={hours}
          minutes={minutes}
          labels={labels}
          onChangeTime={updateTime}
        />
        <CalendarFooter
          labels={labels}
          onClear={clearValue}
          onToday={selectToday}
          onDone={close}
        />
      </Popover>
    </div>
  );
}

const DateTimePicker = memo(DateTimePickerComponent);
export default DateTimePicker;
