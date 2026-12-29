export const DEFAULT_LABELS = {
  placeholder: 'dd/mm/yyyy hh:mm',
  today: 'Today',
  clear: 'Clear',
  done: 'Done',
  time: 'Time',
  prevMonth: 'Previous month',
  nextMonth: 'Next month',
  close: 'Close',
  hourLabel: 'Hour',
  minuteLabel: 'Minute',
  monthNames: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
};

export const CALENDAR_CELL_COUNT = 42;
export const DEFAULT_HOUR = 23;
export const DEFAULT_MINUTE = 59;
export const HOURS = Array.from({ length: 24 }, (_, i) => i);
export const MINUTES = Array.from({ length: 60 }, (_, i) => i);
