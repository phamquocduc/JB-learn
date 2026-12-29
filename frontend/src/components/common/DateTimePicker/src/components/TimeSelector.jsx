import React, { memo, useMemo } from 'react';
import { ClockIcon } from '@heroicons/react/24/outline';
import Select from '../../../Select';
import { HOURS, MINUTES } from '../constants.js';
import { pad } from '../utils.js';

function TimeSelectorComponent({ hours, minutes, labels, onChangeTime }) {
  const hourOptions = useMemo(
    () => HOURS.map((h) => ({ value: h, label: pad(h) })),
    []
  );
  const minuteOptions = useMemo(
    () => MINUTES.map((m) => ({ value: m, label: pad(m) })),
    []
  );

  return (
    <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <ClockIcon className="w-4 h-4 text-slate-500" aria-hidden="true" />
        <span>{labels.time}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="w-[76px]">
          <Select
            ariaLabel={labels.hourLabel}
            value={hours}
            options={hourOptions}
            onChange={(nextHour) => onChangeTime(nextHour, minutes)}
            size="sm"
            placement="top-start"
            mobileSheet={false}
            zIndexClass="z-[70]"
            data-popover-nested="true"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">:</span>
        <div className="w-[76px]">
          <Select
            ariaLabel={labels.minuteLabel}
            value={minutes}
            options={minuteOptions}
            onChange={(nextMinute) => onChangeTime(hours, nextMinute)}
            size="sm"
            placement="top-start"
            mobileSheet={false}
            zIndexClass="z-[70]"
            data-popover-nested="true"
          />
        </div>
      </div>
    </div>
  );
}

const TimeSelector = memo(TimeSelectorComponent);
export default TimeSelector;
