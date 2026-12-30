import type { ComponentType } from 'react';
import type { PillRadioGroupProps } from './src/types';

export type {
  PillRadioGroupProps,
  PillRadioOption,
  PillRadioOptionItem,
  PillRadioSize,
} from './src/types';
export {
  usePillRadioGroup,
  normalizePillOptions,
  resolvePillRadioState,
  getNextEnabledPillIndex,
} from './src/usePillRadioGroup';

declare const PillRadioGroup: ComponentType<PillRadioGroupProps>;
export default PillRadioGroup;
