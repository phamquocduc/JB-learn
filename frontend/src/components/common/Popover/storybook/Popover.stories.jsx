import React, { useRef, useState } from 'react';
import Popover from '../src/Popover.jsx';

const meta = {
  title: 'Common/Popover',
  component: Popover,
  tags: ['autodocs'],
};

export default meta;

function PopoverDemo({ placement = 'bottom-start', matchTriggerWidth = false, bottom = false }) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);

  return (
    <div className={bottom ? 'fixed inset-x-0 bottom-4 flex justify-center' : 'p-12 flex justify-center'}>
      <button
        ref={anchorRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="h-10 w-[260px] px-3.5 rounded-control border border-slate-200 bg-white text-sm font-medium text-slate-900 hover:border-slate-300"
      >
        Toggle Popover ({placement})
      </button>
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={anchorRef}
        placement={placement}
        matchTriggerWidth={matchTriggerWidth}
        ariaLabel="Demo popover"
        className="p-4"
      >
        <div className="text-sm font-medium text-slate-900">Portal Popover</div>
        <p className="text-xs text-slate-600 mt-1">
          Automatically flips above or below the trigger to stay inside the viewport.
        </p>
      </Popover>
    </div>
  );
}

export const Default = {
  render: () => <PopoverDemo matchTriggerWidth />,
};

export const AutoFlipNearBottom = {
  render: () => <PopoverDemo bottom matchTriggerWidth />,
};
