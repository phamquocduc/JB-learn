import React from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { Button } from '../common';

/**
 * Unified pill-shaped filter trigger button used across all filter toolbars.
 */
export default function FilterTriggerButton({
  label,
  ariaLabel,
  isOpen = false,
  activeCount = 0,
  countLabel,
  onClick,
  className = '',
}) {
  return (
    <Button
      variant="primary"
      size="sm"
      onClick={onClick}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-label={ariaLabel || label}
      className={`h-8 sm:h-9 px-3 sm:px-3.5 shrink-0 ${className}`}
    >
      <span>{label}</span>
      {activeCount > 0 && (
        <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-white/20 text-primary-contrast text-[11px] font-semibold tabular-nums leading-none">
          {countLabel ?? activeCount}
        </span>
      )}
      <ChevronDownIcon
        className={`w-4 h-4 transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
        aria-hidden="true"
      />
    </Button>
  );
}
