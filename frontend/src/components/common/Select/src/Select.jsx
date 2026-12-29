import React, { memo } from 'react';
import { ChevronDownIcon, CheckIcon } from '@heroicons/react/24/outline';
import Popover from '../../Popover';
import { SIZE_CLASSES } from './constants.js';
import { useSelect } from './useSelect.js';

/**
 * Library-ready Flat UI Select built on top of `common/Popover`.
 * Replaces ugly native OS `<select>` popups with a consistent, portal-rendered,
 * keyboard-accessible dropdown matching the design system.
 *
 * @param {import('./types').SelectProps} props
 */
function SelectComponent({
  id,
  value,
  onChange,
  options = [],
  placeholder = '',
  disabled = false,
  size = 'md',
  placement = 'bottom-start',
  mobileSheet = true,
  zIndexClass,
  ariaLabel,
  className = '',
  onClick,
  'aria-label': ariaLabelAttr,
  'data-popover-nested': popoverNested,
  ...rest
}) {
  const {
    triggerRef,
    listRef,
    isOpen,
    options: normalizedOptions,
    displayText,
    close,
    getTriggerProps,
    getOptionProps,
  } = useSelect({
    id,
    value,
    onChange,
    options,
    placeholder,
    disabled,
    ariaLabel,
    'aria-label': ariaLabelAttr,
    onClick,
  });

  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <>
      <button
        {...getTriggerProps(rest)}
        className={`w-full rounded-control border border-slate-200 bg-white text-slate-900 font-medium tabular-nums flex items-center justify-between gap-1.5 transition-colors duration-150 hover:border-slate-300 focus:border-sky-700 data-[state=open]:border-sky-700 data-[placeholder]:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-700 data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed ${sizeCls} ${className}`.trim()}
      >
        <span className="truncate">{displayText}</span>
        <ChevronDownIcon
          className="w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150"
          aria-hidden="true"
        />
      </button>

      <Popover
        open={isOpen}
        onClose={close}
        anchorRef={triggerRef}
        placement={placement}
        matchTriggerWidth
        mobileSheet={mobileSheet}
        role="listbox"
        ariaLabel={ariaLabelAttr || ariaLabel || placeholder}
        data-popover-nested={popoverNested}
        className={`p-1 ${zIndexClass || ''}`.trim()}
      >
        <div
          ref={listRef}
          className="max-h-48 overflow-y-auto flex flex-col gap-0.5"
        >
          {normalizedOptions.map((option) => (
            <button
              key={String(option.value)}
              {...getOptionProps(option)}
              className="w-full px-2 py-1.5 rounded-control text-xs font-medium text-slate-700 tabular-nums flex items-center justify-between gap-2 text-left transition-colors duration-150 hover:bg-slate-100 data-[selected]:bg-sky-50 data-[selected]:text-sky-700 data-[disabled]:opacity-40 data-[disabled]:cursor-not-allowed"
            >
              <span className="truncate">{option.label}</span>
              {String(option.value) === String(value) && (
                <CheckIcon className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      </Popover>
    </>
  );
}

const Select = memo(SelectComponent);
export default Select;
