import type { Meta, StoryObj } from '@storybook/angular';
import { NxSegmented } from './segmented';

const meta: Meta<NxSegmented<string>> = {
  title: 'UI/Segmented',
  component: NxSegmented,
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md'] } },
  args: {
    label: 'Tema',
    value: 'system',
    size: 'md',
    disabled: false,
    options: [
      { value: 'system', label: 'Sistema' },
      { value: 'light', label: 'Claro' },
      { value: 'dark', label: 'Oscuro' },
    ],
  },
};

export default meta;
type Story = StoryObj<NxSegmented<string>>;

export const Theme: Story = {};

export const Disabled: Story = { args: { disabled: true } };
