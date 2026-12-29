import type { ComponentType } from 'react';
import type { ButtonProps } from './src/types';

export type { ButtonProps, ButtonSize, ButtonVariant } from './src/types';
export { useButton } from './src/useButton';

declare const Button: ComponentType<ButtonProps>;
export default Button;
