import type { ComponentType } from 'react';
import type { ToggleProps } from './src/types';

export type { ToggleProps, ToggleSize } from './src/types';
export { useToggle, resolveToggleState } from './src/useToggle';
export { TOGGLE_SIZES, DEFAULT_SIZE } from './src/constants';

declare const Toggle: ComponentType<ToggleProps>;
export default Toggle;
