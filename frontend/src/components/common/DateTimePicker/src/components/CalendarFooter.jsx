import React, { memo } from 'react';

function CalendarFooterComponent({ labels, onClear, onToday, onDone }) {
  return (
    <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded-full hover:bg-slate-100 transition-colors duration-150"
        >
          {labels.clear}
        </button>
        <button
          type="button"
          onClick={onToday}
          className="text-xs font-medium text-sky-700 hover:text-sky-800 px-2 py-1 rounded-full hover:bg-sky-50 transition-colors duration-150"
        >
          {labels.today}
        </button>
      </div>
      <button
        type="button"
        onClick={onDone}
        className="h-7 px-3 rounded-full border border-sky-700 bg-sky-700 text-white hover:bg-sky-800 text-xs font-medium transition-colors duration-150"
      >
        {labels.done}
      </button>
    </div>
  );
}

const CalendarFooter = memo(CalendarFooterComponent);
export default CalendarFooter;
