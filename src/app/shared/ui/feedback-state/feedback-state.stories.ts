import type { Meta, StoryObj } from '@storybook/angular';
import { NxEmptyState, NxErrorState } from './feedback-state';

const meta: Meta = {
  title: 'UI/Feedback state',
  render: () => ({
    moduleMetadata: { imports: [NxEmptyState, NxErrorState] },
    template: `
      <div style="display: grid; gap: 24px; max-width: 480px">
        <nx-empty-state
          variant="card"
          heading="Aún no hay movimientos este mes"
          description="Registra tu primer gasto o ingreso para ver tu resumen."
        />
        <nx-error-state variant="card" />
      </div>
    `,
  }),
};

export default meta;

export const States: StoryObj = {};
