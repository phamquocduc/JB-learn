import type { ComponentType } from 'react';
import type { PopoverProps } from './src/types';

export type { PopoverProps } from './src/types';
export { usePopover } from './src/usePopover';
export { computePopoverPosition } from './src/utils';

declare const Popover: ComponentType<PopoverProps>;
export default Popover;
