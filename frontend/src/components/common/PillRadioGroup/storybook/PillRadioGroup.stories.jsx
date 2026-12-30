import React, { useState } from 'react';
import PillRadioGroup from '../src/PillRadioGroup.jsx';
import { JLPT_PILL_OPTIONS } from '../../../../constants/cards.js';

const TOPIC_DEMO_OPTIONS = [
  { value: 'life', label: 'Daily Life' },
  { value: 'conversation', label: 'Conversation' },
  { value: 'business', label: 'Business' },
  { value: 'news', label: 'News' },
  { value: 'culture', label: 'Culture' },
];

const meta = {
  title: 'Common/PillRadioGroup',
  component: PillRadioGroup,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: 'select',
      options: ['xs', 'sm', 'md'],
    },
    disabled: { control: 'boolean' },
  },
};

export default meta;

function DefaultDemo(args) {
  const [selected, setSelected] = useState('life');
  return (
    <PillRadioGroup
      {...args}
      ariaLabel="Topic"
      options={TOPIC_DEMO_OPTIONS}
      value={selected}
      onChange={setSelected}
    />
  );
}

export const Default = {
  render: (args) => <DefaultDemo {...args} />,
};

function JlptLevelsDemo() {
  const [level, setLevel] = useState('all');
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-xs font-medium text-slate-400">Level:</span>
      <PillRadioGroup
        size="sm"
        ariaLabel="JLPT Level"
        options={[{ value: 'all', label: 'All' }, ...JLPT_PILL_OPTIONS]}
        value={level}
        onChange={setLevel}
      />
    </div>
  );
}

export const JlptLevels = {
  render: () => <JlptLevelsDemo />,
};

export const Sizes = {
  render: () => (
    <div className="flex flex-col gap-3 items-start">
      <PillRadioGroup
        size="xs"
        ariaLabel="Extra small"
        options={['N5', 'N4', 'N3']}
        value="N5"
      />
      <PillRadioGroup
        size="sm"
        ariaLabel="Small"
        options={['N5', 'N4', 'N3']}
        value="N4"
      />
      <PillRadioGroup
        size="md"
        ariaLabel="Medium"
        options={['N5', 'N4', 'N3']}
        value="N3"
      />
    </div>
  ),
};

export const DisabledOptionAndGroup = {
  render: () => (
    <div className="flex flex-col gap-3 items-start">
      <PillRadioGroup
        size="sm"
        ariaLabel="Partial disabled"
        options={[
          { value: 'N5', label: 'N5' },
          { value: 'N4', label: 'N4', disabled: true },
          { value: 'N3', label: 'N3' },
        ]}
        value="N5"
      />
      <PillRadioGroup
        size="sm"
        ariaLabel="All disabled"
        disabled
        options={['N5', 'N4', 'N3']}
        value="N3"
      />
    </div>
  ),
};
