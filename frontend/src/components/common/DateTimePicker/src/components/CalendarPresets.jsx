import React, { memo } from 'react';

function CalendarPresetsComponent({ presets, onSelectPreset }) {
  if (!presets || presets.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-1 pb-1.5">
      {presets.map((preset) => (
        <button
          key={preset.label}
          type="button"
          onClick={() => onSelectPreset(preset.offsetHours)}
          className="h-6 px-2.5 rounded-full border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-700 text-[11px] font-medium text-slate-700 transition-colors duration-150"
        >
          {preset.label}
        </button>
      ))}
    </div>
  );
}

const CalendarPresets = memo(CalendarPresetsComponent);
export default CalendarPresets;
