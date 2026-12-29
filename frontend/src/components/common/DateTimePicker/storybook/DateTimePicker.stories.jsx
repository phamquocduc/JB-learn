import React, { useState } from 'react';
import DateTimePicker from '../src/DateTimePicker.jsx';

const meta = {
  title: 'Common/DateTimePicker',
  component: DateTimePicker,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    placeholder: { control: 'text' },
    value: { control: 'text' },
  },
};

export default meta;

function ControlledTemplate(args) {
  const [val, setVal] = useState(args.value || '');
  return (
    <div className="w-[320px]">
      <DateTimePicker {...args} value={val} onChange={setVal} />
    </div>
  );
}

export const Default = {
  render: (args) => <ControlledTemplate {...args} />,
  args: {
    id: 'dtp-default',
    placeholder: 'dd/mm/yyyy hh:mm',
    disabled: false,
  },
};

export const WithValue = {
  render: (args) => <ControlledTemplate {...args} />,
  args: {
    id: 'dtp-with-value',
    value: '2026-12-28T18:30',
  },
};

export const WithPresets = {
  render: (args) => <ControlledTemplate {...args} />,
  args: {
    id: 'dtp-with-presets',
    presets: [
      { label: '+24h', offsetHours: 24 },
      { label: '+7d', offsetHours: 24 * 7 },
      { label: '+30d', offsetHours: 24 * 30 },
    ],
  },
};

export const VietnameseLocale = {
  render: (args) => <ControlledTemplate {...args} />,
  args: {
    id: 'dtp-vi',
    presets: [
      { label: '+24 giờ', offsetHours: 24 },
      { label: '+7 ngày', offsetHours: 24 * 7 },
      { label: '+30 ngày', offsetHours: 24 * 30 },
    ],
    labels: {
      placeholder: 'Chọn ngày và giờ',
      today: 'Hôm nay',
      clear: 'Xoá',
      done: 'Xong',
      time: 'Giờ',
      prevMonth: 'Tháng trước',
      nextMonth: 'Tháng sau',
      close: 'Đóng',
      hourLabel: 'Giờ',
      minuteLabel: 'Phút',
      monthNames: [
        'Tháng 1,',
        'Tháng 2,',
        'Tháng 3,',
        'Tháng 4,',
        'Tháng 5,',
        'Tháng 6,',
        'Tháng 7,',
        'Tháng 8,',
        'Tháng 9,',
        'Tháng 10,',
        'Tháng 11,',
        'Tháng 12,',
      ],
      weekdays: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    },
  },
};

export const Disabled = {
  render: (args) => <ControlledTemplate {...args} />,
  args: {
    id: 'dtp-disabled',
    value: '2026-12-28T09:00',
    disabled: true,
  },
};
