import type { ComponentType } from 'react';
import type { SelectProps } from './src/types';

export type { SelectOption, SelectProps } from './src/types';
export { useSelect } from './src/useSelect';

declare const Select: ComponentType<SelectProps>;
export default Select;
