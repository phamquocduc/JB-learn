import React, { memo } from 'react';
import { useToggle } from './useToggle.js';

const TRACK_BASE_CLASSES = [
  'relative inline-flex shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150 cursor-pointer',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700',
  'data-[checked=false]:bg-slate-200 data-[checked=false]:border-slate-300 data-[checked=false]:hover:bg-slate-300/80',
  'data-[checked=true]:bg-primary data-[checked=true]:border-primary data-[checked=true]:hover:bg-primary-hover data-[checked=true]:active:bg-primary-active',
  'data-[size=sm]:h-5 data-[size=sm]:w-9',
  'data-[size=md]:h-6 data-[size=md]:w-11',
].join(' ');

const THUMB_BASE_CLASSES = [
  'pointer-events-none block rounded-full bg-white transition-transform duration-150',
  'data-[size=sm]:h-3.5 data-[size=sm]:w-3.5 data-[size=sm]:data-[checked=true]:translate-x-4',
  'data-[size=md]:h-4.5 data-[size=md]:w-4.5 data-[size=md]:data-[checked=true]:translate-x-5',
].join(' ');

/**
 * Library-ready Flat UI Toggle switch component.
 * Styled entirely via `data-*` attributes (`data-checked`, `data-size`, `data-disabled`)
 * and semantic primary tokens (`bg-primary`, `hover:bg-primary-hover`).
 *
 * @param {import('./types').ToggleProps} props
 */
function ToggleComponent({
  checked = false,
  onChange,
  label,
  size = 'sm',
  disabled = false,
  ariaLabel,
  'aria-label': ariaLabelAttr,
  className = '',
  ...rest
}) {
  const { size: resolvedSize, checked: isChecked, getToggleProps } = useToggle({
    checked,
    onChange,
    size,
    disabled,
    ariaLabel,
    'aria-label': ariaLabelAttr,
  });

  const switchButton = (
    <button
      {...getToggleProps(rest)}
      className={`${TRACK_BASE_CLASSES} ${!label ? className : ''}`.trim()}
    >
      <span
        data-size={resolvedSize}
        data-checked={isChecked ? 'true' : 'false'}
        className={THUMB_BASE_CLASSES}
        aria-hidden="true"
      />
    </button>
  );

  if (!label) return switchButton;

  return (
    <label
      data-disabled={disabled ? 'true' : undefined}
      className={`inline-flex items-center gap-2 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${className}`.trim()}
    >
      {switchButton}
      <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
        {label}
      </span>
    </label>
  );
}

const Toggle = memo(ToggleComponent);
export default Toggle;
