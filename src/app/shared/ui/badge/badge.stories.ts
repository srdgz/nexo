import type { Meta, StoryObj } from '@storybook/angular';
import { NxBadge } from './badge';

const meta: Meta<NxBadge> = {
  title: 'UI/Badge',
  component: NxBadge,
  argTypes: {
    tone: {
      control: 'select',
      options: ['neutral', 'success', 'warning', 'danger', 'info', 'navy'],
    },
    appearance: { control: 'inline-radio', options: ['soft', 'solid', 'dot', 'outline'] },
  },
  args: { tone: 'success', appearance: 'soft' },
  render: (args) => ({
    props: args,
    template: `<nx-badge [tone]="tone" [appearance]="appearance">Pagado</nx-badge>`,
  }),
};

export default meta;
type Story = StoryObj<NxBadge>;

export const Soft: Story = {};

export const Tones: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 12px">
        @for (appearance of ['soft', 'solid', 'dot', 'outline']; track appearance) {
          <div style="display: flex; flex-wrap: wrap; gap: 8px">
            @for (tone of ['neutral', 'success', 'warning', 'danger', 'info', 'navy']; track tone) {
              <nx-badge [tone]="$any(tone)" [appearance]="$any(appearance)">{{ tone }}</nx-badge>
            }
          </div>
        }
      </div>
    `,
  }),
};
