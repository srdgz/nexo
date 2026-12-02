import type { Meta, StoryObj } from '@storybook/angular';
import { NxChip } from './chip';

const meta: Meta<NxChip> = {
  title: 'UI/Chip',
  component: NxChip,
  args: { selected: true, count: 3 },
  render: (args) => ({
    props: args,
    template: `
      <div style="display: flex; gap: 8px" role="group" aria-label="Estado de las tareas">
        <button nx-chip [selected]="selected" [count]="count">Pendientes</button>
        <button nx-chip [count]="1">En curso</button>
        <button nx-chip>Completadas</button>
      </div>
    `,
  }),
};

export default meta;
type Story = StoryObj<NxChip>;

export const Filters: Story = {};
