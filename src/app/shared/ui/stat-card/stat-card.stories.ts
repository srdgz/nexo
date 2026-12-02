import type { Meta, StoryObj } from '@storybook/angular';
import { NxStatCard } from './stat-card';

const meta: Meta<NxStatCard> = {
  title: 'UI/Stat card',
  component: NxStatCard,
  argTypes: { variant: { control: 'inline-radio', options: ['default', 'highlight'] } },
  args: {
    label: 'Gastos',
    value: '1.686,58 €',
    trend: { direction: 'up', text: '+1,2 % vs. mes anterior', tone: 'negative' },
    variant: 'default',
    loading: false,
  },
  render: (args) => ({
    props: args,
    template: `<div style="max-width: 260px"><nx-stat-card [label]="label" [value]="value" [trend]="trend" [variant]="variant" [loading]="loading" /></div>`,
  }),
};

export default meta;
type Story = StoryObj<NxStatCard>;

export const Default: Story = {};

export const Highlight: Story = {
  args: {
    label: 'Balance',
    value: '1.513,42 €',
    variant: 'highlight',
    trend: { direction: 'down', text: '-8,1 % vs. mes anterior', tone: 'neutral' },
  },
};

export const Loading: Story = { args: { loading: true } };
