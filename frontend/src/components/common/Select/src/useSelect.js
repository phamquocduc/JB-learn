import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  findSelectedOption,
  getNextEnabledIndex,
  normalizeOptions,
} from './utils.js';

/**
 * Headless hook for the Select component.
 * Encapsulates option normalization, keyboard navigation (Arrow/Enter/Escape),
 * active-option scrolling, and prop-getters for trigger & option items.
 *
 * @param {import('./types').SelectProps} options
 */
export function useSelect({
  id,
  value,
  onChange,
  options: rawOptions = [],
  placeholder = '',
  disabled = false,
  ariaLabel,
  'aria-label': ariaLabelAttr,
  onClick,
}) {
  const triggerRef = useRef(null);
  const listRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);

  const options = useMemo(() => normalizeOptions(rawOptions), [rawOptions]);
  const selectedOption = useMemo(
    () => findSelectedOption(options, value),
    [options, value]
  );

  // Scroll selected option into view whenever menu opens
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector('[data-selected]');
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'center' });
    }
  }, [isOpen]);

  const close = useCallback(() => setIsOpen(false), []);

  const toggleOpen = useCallback(() => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
  }, [disabled]);

  const selectOption = useCallback(
    (option) => {
      if (option.disabled) return;
      onChange?.(option.value);
      setIsOpen(false);
    },
    [onChange]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (disabled) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
          return;
        }
        const currentIdx = options.findIndex(
          (opt) => String(opt.value) === String(value)
        );
        const dir = event.key === 'ArrowDown' ? 1 : -1;
        const nextIdx = getNextEnabledIndex(options, currentIdx, dir);
        if (nextIdx >= 0) {
          onChange?.(options[nextIdx].value);
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleOpen();
      }
    },
    [disabled, isOpen, options, value, onChange, toggleOpen]
  );

  const getTriggerProps = useCallback(
    (userProps = {}) => ({
      ...userProps,
      ref: triggerRef,
      id,
      type: 'button',
      role: 'combobox',
      disabled,
      'data-state': isOpen ? 'open' : 'closed',
      'data-placeholder': !selectedOption ? '' : undefined,
      'data-disabled': disabled ? '' : undefined,
      'aria-haspopup': 'listbox',
      'aria-expanded': isOpen,
      'aria-label': ariaLabelAttr || ariaLabel || placeholder,
      onClick: (event) => {
        toggleOpen();
        onClick?.(event);
        userProps.onClick?.(event);
      },
      onKeyDown: (event) => {
        handleKeyDown(event);
        userProps.onKeyDown?.(event);
      },
    }),
    [
      id,
      disabled,
      isOpen,
      selectedOption,
      ariaLabelAttr,
      ariaLabel,
      placeholder,
      toggleOpen,
      onClick,
      handleKeyDown,
    ]
  );

  const getOptionProps = useCallback(
    (option) => {
      const isSelected = String(option.value) === String(value);
      return {
        type: 'button',
        role: 'option',
        disabled: option.disabled,
        'data-selected': isSelected ? '' : undefined,
        'data-disabled': option.disabled ? '' : undefined,
        'aria-selected': isSelected,
        onClick: (event) => {
          event.stopPropagation();
          selectOption(option);
        },
      };
    },
    [value, selectOption]
  );

  return {
    triggerRef,
    listRef,
    isOpen,
    options,
    displayText: selectedOption ? selectedOption.label : placeholder,
    close,
    getTriggerProps,
    getOptionProps,
  };
}
