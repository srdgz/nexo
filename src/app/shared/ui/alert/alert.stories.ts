import type { Meta, StoryObj } from '@storybook/angular';
import { NxAlert } from './alert';

const meta: Meta<NxAlert> = {
  title: 'UI/Alert',
  component: NxAlert,
  argTypes: { tone: { control: 'inline-radio', options: ['info', 'success', 'danger'] } },
  args: { tone: 'info' },
  render: (args) => ({
    props: args,
    template: `<nx-alert [tone]="tone">Te hemos enviado un enlace para confirmar el nuevo email.</nx-alert>`,
  }),
};

export default meta;
type Story = StoryObj<NxAlert>;

export const Info: Story = {};

export const Success: Story = { args: { tone: 'success' } };

export const Danger: Story = { args: { tone: 'danger' } };
