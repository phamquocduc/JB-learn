import React, { useState } from 'react';
import Select from '../src/Select.jsx';

const meta = {
  title: 'Common/Select',
  component: Select,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
};

export default meta;

function SelectTemplate(args) {
  const [val, setVal] = useState(args.value);
  return (
    <div className="w-[220px]">
      <Select {...args} value={val} onChange={setVal} />
    </div>
  );
}

export const Default = {
  render: (args) => <SelectTemplate {...args} />,
  args: {
    placeholder: 'Select level',
    options: [
      { value: 'N5', label: 'JLPT N5' },
      { value: 'N4', label: 'JLPT N4' },
      { value: 'N3', label: 'JLPT N3' },
      { value: 'N2', label: 'JLPT N2' },
      { value: 'N1', label: 'JLPT N1' },
    ],
  },
};

function CompactTimeDemo() {
  const [hour, setHour] = useState(18);
  return (
    <div className="w-[72px]">
      <Select
        size="sm"
        value={hour}
        onChange={setHour}
        mobileSheet={false}
        options={Array.from({ length: 24 }, (_, h) => ({
          value: h,
          label: String(h).padStart(2, '0'),
        }))}
      />
    </div>
  );
}

export const CompactTime = {
  render: () => <CompactTimeDemo />,
};
