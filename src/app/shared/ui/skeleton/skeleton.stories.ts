import type { Meta, StoryObj } from '@storybook/angular';
import { NxSkeleton } from './skeleton';

const meta: Meta<NxSkeleton> = {
  title: 'UI/Skeleton',
  component: NxSkeleton,
  argTypes: {
    variant: { control: 'inline-radio', options: ['line', 'card', 'list-row', 'chart'] },
  },
  args: { variant: 'card' },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 420px"><nx-skeleton [variant]="variant" /></div>`,
  }),
};

export default meta;
type Story = StoryObj<NxSkeleton>;

export const Card: Story = {};

export const Chart: Story = { args: { variant: 'chart' } };
