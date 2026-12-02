import type { Meta, StoryObj } from '@storybook/angular';
import { NxAvatar } from './avatar';

const meta: Meta<NxAvatar> = {
  title: 'UI/Avatar',
  component: NxAvatar,
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] } },
  args: { name: 'Laura Martín', src: null, size: 'lg', decorative: false },
};

export default meta;
type Story = StoryObj<NxAvatar>;

export const Initials: Story = {};

export const WithoutName: Story = { args: { name: '' } };

export const Sizes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 12px; align-items: center">
        <nx-avatar name="Laura Martín" size="sm" />
        <nx-avatar name="Laura Martín" />
        <nx-avatar name="Laura Martín" size="lg" />
        <nx-avatar name="Laura Martín" size="xl" />
      </div>
    `,
  }),
};
