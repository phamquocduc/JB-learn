import React, { memo } from 'react';

function CalendarGridComponent({ weekdays, monthCells, getDayCellProps }) {
  return (
    <>
      <div className="grid grid-cols-7 gap-0.5 pb-0.5">
        {weekdays.map((wd) => (
          <div
            key={wd}
            className="text-center text-[11px] font-medium text-slate-500 py-0.5"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {monthCells.map((cell) => (
          <button
            key={cell.date.toISOString()}
            {...getDayCellProps(cell)}
            className="h-7 w-full rounded-control border border-transparent text-xs font-medium text-slate-800 tabular-nums transition-colors duration-150 hover:bg-slate-100 data-[outside-month]:text-slate-400 data-[outside-month]:hover:bg-slate-50 data-[today]:bg-sky-50 data-[today]:text-sky-700 data-[today]:border-sky-200 data-[today]:hover:bg-sky-100 data-[selected]:bg-sky-700 data-[selected]:text-white data-[selected]:border-sky-700 data-[selected]:hover:bg-sky-800"
          >
            {cell.date.getDate()}
          </button>
        ))}
      </div>
    </>
  );
}

const CalendarGrid = memo(CalendarGridComponent);
export default CalendarGrid;
