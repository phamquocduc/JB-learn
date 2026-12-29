import type { ComponentPropsWithoutRef } from 'react';

/**
 * Localized UI labels used throughout the DateTimePicker component.
 */
export interface DateTimePickerLabels {
  /**
   * Placeholder text shown when no date-time value is selected.
   */
  placeholder: string;

  /**
   * Label for the button that jumps to and selects the current date and time.
   */
  today: string;

  /**
   * Label for the button that clears the selected value.
   */
  clear: string;

  /**
   * Label for the button that confirms the selection and closes the picker.
   */
  done: string;

  /**
   * Label displayed beside the hour and minute selectors.
   */
  time: string;

  /**
   * Accessible label for navigating to the previous month.
   */
  prevMonth: string;

  /**
   * Accessible label for navigating to the next month.
   */
  nextMonth: string;

  /**
   * Accessible label for closing the picker dialog on mobile viewports.
   */
  close: string;

  /**
   * Accessible label for the hour selector.
   */
  hourLabel: string;

  /**
   * Accessible label for the minute selector.
   */
  minuteLabel: string;

  /**
   * Ordered list of 12 localized month names (January through December).
   */
  monthNames: string[];

  /**
   * Ordered list of 7 short localized weekday headers (Monday through Sunday).
   */
  weekdays: string[];
}

/**
 * Quick relative offset shortcut rendered as a preset pill in the picker.
 */
export interface DateTimePickerPreset {
  /**
   * Display text shown inside the preset button (for example, `+24h` or `+7d`).
   */
  label: string;

  /**
   * Number of hours added to the current timestamp when the preset is clicked.
   */
  offsetHours: number;
}

/**
 * Props for the DateTimePicker component.
 * Inherits all native `<button>` attributes except conflicting controlled keys.
 */
export interface DateTimePickerProps
  extends Omit<
    ComponentPropsWithoutRef<'button'>,
    'value' | 'onChange' | 'type' | 'children' | 'defaultValue'
  > {
  /**
   * Controlled date-time value accepted as `YYYY-MM-DDTHH:mm`, an ISO string, or a `Date`.
   */
  value?: string | Date | null;

  /**
   * Callback invoked with a local `YYYY-MM-DDTHH:mm` string on change, or `''` when cleared.
   */
  onChange?: (value: string) => void;

  /**
   * Placeholder text overriding `labels.placeholder` when no value is selected.
   */
  placeholder?: string;

  /**
   * Partial map of localized labels merged with `DEFAULT_LABELS`.
   */
  labels?: Partial<DateTimePickerLabels>;

  /**
   * Optional quick-select relative time shortcuts displayed above the calendar grid.
   */
  presets?: DateTimePickerPreset[];

  /**
   * Optional shorthand alias for the trigger button's `aria-label` attribute.
   */
  ariaLabel?: string;
}
