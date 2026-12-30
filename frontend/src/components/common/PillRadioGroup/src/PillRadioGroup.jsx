import React, { memo } from 'react';
import { usePillRadioGroup } from './usePillRadioGroup.js';

const PILL_BASE_CLASSES = [
  'rounded-full border inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 cursor-pointer',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700',
  'data-[size=xs]:h-7 data-[size=xs]:px-2.5 data-[size=xs]:text-xs',
  'data-[size=sm]:h-8 data-[size=sm]:px-3 data-[size=sm]:text-xs',
  'data-[size=md]:h-9 data-[size=md]:px-3.5 data-[size=md]:text-xs data-[size=md]:sm:text-sm',
].join(' ');

const DEFAULT_ACTIVE_CLASS =
  'bg-primary hover:bg-primary-hover active:bg-primary-active text-primary-contrast border-transparent font-semibold';
const DEFAULT_INACTIVE_CLASS =
  'bg-slate-100 text-slate-700 border-transparent hover:bg-slate-200/70 hover:text-slate-900 font-medium';

/**
 * Library-ready Flat UI wrap-friendly PillRadioGroup component.
 * Styled via `data-*` attributes (`data-size`, `data-checked`, `data-disabled`) and optional per-option classes.
 *
 * @param {import('./types').PillRadioGroupProps} props
 */
function PillRadioGroupComponent({
  options: rawOptions = [],
  value,
  onChange,
  ariaLabel,
  'aria-label': ariaLabelAttr,
  size = 'sm',
  disabled = false,
  className = '',
  ...rest
}) {
  const { options, getGroupProps, getOptionProps } = usePillRadioGroup({
    options: rawOptions,
    value,
    onChange,
    size,
    disabled,
    ariaLabel,
    'aria-label': ariaLabelAttr,
  });

  return (
    <div
      {...getGroupProps(rest)}
      className={`flex flex-wrap items-center gap-1.5 ${className}`.trim()}
    >
      {options.map((option, index) => {
        const optionProps = getOptionProps(option, index);
        const isChecked = optionProps['data-checked'] === 'true';
        const stateClasses = isChecked
          ? option.activeClassName || DEFAULT_ACTIVE_CLASS
          : option.inactiveClassName || DEFAULT_INACTIVE_CLASS;

        return (
          <button
            key={String(option.value)}
            {...optionProps}
            className={`${PILL_BASE_CLASSES} ${stateClasses}`.trim()}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const PillRadioGroup = memo(PillRadioGroupComponent);
export default PillRadioGroup;
