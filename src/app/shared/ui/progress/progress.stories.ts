import type { Meta, StoryObj } from '@storybook/angular';
import { NxProgress } from './progress';

const meta: Meta<NxProgress> = {
  title: 'UI/Progress',
  component: NxProgress,
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 400 } },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
  args: { value: 170, max: 200, label: 'Alimentación', valueText: '170 € de 200 €', size: 'md' },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 360px"><nx-progress [value]="value" [max]="max" [label]="label" [valueText]="valueText" [size]="size" /></div>`,
  }),
};

export default meta;
type Story = StoryObj<NxProgress>;

export const Warning: Story = {};

export const Ok: Story = { args: { value: 60, valueText: '60 € de 200 €' } };

export const Over: Story = { args: { value: 240, valueText: '240 € de 200 €' } };
