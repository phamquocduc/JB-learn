import React, { useState } from 'react';
import Toggle from '../src/Toggle.jsx';

const meta = {
  title: 'Common/Toggle',
  component: Toggle,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md'],
    },
    disabled: { control: 'boolean' },
    checked: { control: 'boolean' },
  },
};

export default meta;

function DefaultDemo(args) {
  const [checked, setChecked] = useState(Boolean(args.checked ?? true));
  return (
    <Toggle
      {...args}
      checked={checked}
      onChange={setChecked}
      label={args.label ?? 'Furigana'}
      ariaLabel="Toggle Furigana"
    />
  );
}

export const Default = {
  render: (args) => <DefaultDemo {...args} />,
};

function SizesDemo() {
  const [small, setSmall] = useState(true);
  const [medium, setMedium] = useState(true);
  return (
    <div className="flex flex-col gap-3 items-start">
      <Toggle
        size="sm"
        checked={small}
        onChange={setSmall}
        label="Small (sm)"
      />
      <Toggle
        size="md"
        checked={medium}
        onChange={setMedium}
        label="Medium (md)"
      />
    </div>
  );
}

export const Sizes = {
  render: () => <SizesDemo />,
};

export const DisabledStates = {
  render: () => (
    <div className="flex flex-col gap-3 items-start">
      <Toggle checked={false} disabled label="Disabled off" />
      <Toggle checked={true} disabled label="Disabled on" />
    </div>
  ),
};
