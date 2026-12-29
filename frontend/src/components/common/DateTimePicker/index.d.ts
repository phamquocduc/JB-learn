import type { ComponentType } from 'react';
import type { DateTimePickerLabels, DateTimePickerProps } from './src/types';

export type {
  DateTimePickerLabels,
  DateTimePickerPreset,
  DateTimePickerProps,
} from './src/types';

export declare const DEFAULT_LABELS: DateTimePickerLabels;
export { useDateTimePicker } from './src/useDateTimePicker';

declare const DateTimePicker: ComponentType<DateTimePickerProps>;
export default DateTimePicker;
