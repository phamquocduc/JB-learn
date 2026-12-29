import React from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import Button from '../src/Button.jsx';

const meta = {
  title: 'Common/Button',
  component: Button,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'ghost', 'destructive', 'badge'],
    },
    size: {
      control: 'select',
      options: ['badge', 'sm', 'md', 'lg', 'icon'],
    },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
  },
};

export default meta;

export const Primary = {
  args: {
    variant: 'primary',
    size: 'md',
    children: 'Create classroom',
  },
};

export const Secondary = {
  args: {
    variant: 'secondary',
    size: 'md',
    children: 'Cancel',
  },
};

export const Ghost = {
  args: {
    variant: 'ghost',
    size: 'md',
    children: 'Skip for now',
  },
};

export const Destructive = {
  args: {
    variant: 'destructive',
    size: 'sm',
    children: (
      <>
        <TrashIcon className="w-4 h-4" aria-hidden="true" />
        Delete classroom
      </>
    ),
  },
};

export const Badge = {
  args: {
    variant: 'badge',
    size: 'badge',
    children: 'JLPT N3',
  },
};

export const Sizes = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="badge" variant="badge">Badge</Button>
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" aria-label="Add">
        <PlusIcon className="w-4 h-4" aria-hidden="true" />
      </Button>
    </div>
  ),
};

export const Loading = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" loading>Saving...</Button>
      <Button variant="secondary" loading>Loading</Button>
      <Button variant="destructive" size="sm" loading>Deleting</Button>
      <Button variant="primary" size="icon" loading aria-label="Loading" />
    </div>
  ),
};

export const Disabled = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="primary" disabled>Primary</Button>
      <Button variant="secondary" disabled>Secondary</Button>
      <Button variant="destructive" disabled>Destructive</Button>
    </div>
  ),
};
