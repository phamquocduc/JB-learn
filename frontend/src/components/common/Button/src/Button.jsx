import React, { memo } from 'react';
import { useButton } from './useButton.js';

const BUTTON_BASE_CLASSES = [
  'inline-flex items-center justify-center whitespace-nowrap rounded-full transition-colors duration-150 cursor-pointer',
  'disabled:opacity-50 disabled:cursor-not-allowed data-[loading=true]:cursor-wait',
  'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700',
  // Variants via data-variant
  'data-[variant=primary]:bg-primary data-[variant=primary]:hover:bg-primary-hover data-[variant=primary]:active:bg-primary-active data-[variant=primary]:text-primary-contrast data-[variant=primary]:font-semibold data-[variant=primary]:border data-[variant=primary]:border-primary data-[variant=primary]:hover:border-primary-hover',
  'data-[variant=secondary]:bg-white data-[variant=secondary]:hover:bg-slate-50 data-[variant=secondary]:active:bg-slate-100 data-[variant=secondary]:text-slate-800 data-[variant=secondary]:font-medium data-[variant=secondary]:border data-[variant=secondary]:border-slate-300 data-[variant=secondary]:hover:border-slate-400',
  'data-[variant=ghost]:bg-transparent data-[variant=ghost]:hover:bg-slate-100 data-[variant=ghost]:active:bg-slate-200/70 data-[variant=ghost]:text-slate-700 data-[variant=ghost]:hover:text-slate-900 data-[variant=ghost]:font-medium data-[variant=ghost]:border data-[variant=ghost]:border-transparent',
  'data-[variant=destructive]:bg-red-50 data-[variant=destructive]:hover:bg-red-100 data-[variant=destructive]:active:bg-red-200/70 data-[variant=destructive]:text-red-700 data-[variant=destructive]:font-medium data-[variant=destructive]:border data-[variant=destructive]:border-red-200 data-[variant=destructive]:hover:border-red-300',
  'data-[variant=badge]:bg-white data-[variant=badge]:hover:bg-sky-50 data-[variant=badge]:text-slate-700 data-[variant=badge]:hover:text-sky-800 data-[variant=badge]:font-medium data-[variant=badge]:border data-[variant=badge]:border-slate-300 data-[variant=badge]:hover:border-sky-300',
  // Sizes via data-size
  'data-[size=badge]:h-8 data-[size=badge]:px-3 data-[size=badge]:text-xs data-[size=badge]:gap-1.5',
  'data-[size=sm]:h-8 data-[size=sm]:px-3 data-[size=sm]:text-xs data-[size=sm]:gap-1.5',
  'data-[size=md]:h-9 data-[size=md]:sm:h-10 data-[size=md]:px-3.5 data-[size=md]:sm:px-4 data-[size=md]:text-sm data-[size=md]:gap-2',
  'data-[size=lg]:h-10 data-[size=lg]:sm:h-11 data-[size=lg]:px-4 data-[size=lg]:sm:px-5 data-[size=lg]:text-sm data-[size=lg]:gap-2',
  'data-[size=icon]:w-8 data-[size=icon]:h-8 data-[size=icon]:sm:w-9 data-[size=icon]:sm:h-9 data-[size=icon]:p-0',
].join(' ');

const SPINNER_BASE_CLASSES = [
  'rounded-full border-2 border-current border-t-transparent animate-spin shrink-0',
  'data-[size=badge]:w-3.5 data-[size=badge]:h-3.5',
  'data-[size=sm]:w-3.5 data-[size=sm]:h-3.5',
  'data-[size=md]:w-4 data-[size=md]:h-4',
  'data-[size=lg]:w-4 data-[size=lg]:h-4',
  'data-[size=icon]:w-4 data-[size=icon]:h-4',
].join(' ');

/**
 * Library-ready Flat UI Button component.
 * Styled entirely via `data-*` attributes (`data-variant`, `data-size`, `data-disabled`, `data-loading`).
 *
 * @param {import('./types').ButtonProps} props
 */
function ButtonComponent({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  disabled = false,
  loading = false,
  onClick,
  children,
  ...rest
}) {
  const { isLoading, size: resolvedSize, getButtonProps } = useButton({
    variant,
    size,
    type,
    disabled,
    loading,
    onClick,
  });

  return (
    <button
      {...getButtonProps(rest)}
      className={`${BUTTON_BASE_CLASSES} ${className}`.trim()}
    >
      {isLoading && (
        <span
          data-size={resolvedSize}
          className={SPINNER_BASE_CLASSES}
          aria-hidden="true"
        />
      )}
      {isLoading && resolvedSize === 'icon' ? null : children}
    </button>
  );
}

const Button = memo(ButtonComponent);
export default Button;
