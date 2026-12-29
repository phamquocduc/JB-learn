/**
 * Normalizes mixed primitive or `{ value, label, disabled }` option arrays.
 */
export function normalizeOptions(options = []) {
  return options.map((opt) => {
    if (opt && typeof opt === 'object') {
      return {
        value: opt.value,
        label: opt.label ?? String(opt.value),
        disabled: Boolean(opt.disabled),
      };
    }
    return {
      value: opt,
      label: String(opt),
      disabled: false,
    };
  });
}

export function findSelectedOption(options, value) {
  return options.find((opt) => String(opt.value) === String(value)) || null;
}

export function getNextEnabledIndex(options, currentIndex, direction) {
  if (!options.length) return -1;
  let idx = currentIndex;
  for (let i = 0; i < options.length; i += 1) {
    idx = (idx + direction + options.length) % options.length;
    if (!options[idx].disabled) return idx;
  }
  return -1;
}
