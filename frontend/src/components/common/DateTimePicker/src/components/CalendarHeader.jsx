import React, { memo } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

function CalendarHeaderComponent({ monthLabel, labels, onShiftMonth, onClose }) {
  return (
    <div className="flex items-center justify-between gap-2 pb-1.5">
      <span className="text-sm font-semibold text-slate-900 tabular-nums">
        {monthLabel}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          aria-label={labels.prevMonth}
          className="w-7 h-7 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition-colors duration-150"
        >
          <ChevronLeftIcon className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          aria-label={labels.nextMonth}
          className="w-7 h-7 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition-colors duration-150"
        >
          <ChevronRightIcon className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={labels.close}
          className="sm:hidden w-7 h-7 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center"
        >
          <XMarkIcon className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const CalendarHeader = memo(CalendarHeaderComponent);
export default CalendarHeader;
