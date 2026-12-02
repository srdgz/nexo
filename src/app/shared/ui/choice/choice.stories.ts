import type { Meta, StoryObj } from '@storybook/angular';
import { NxCheckbox, NxSwitch } from './choice';

const meta: Meta = {
  title: 'UI/Choice',
  render: () => ({
    moduleMetadata: { imports: [NxCheckbox, NxSwitch] },
    template: `
      <div style="display: grid; gap: 12px">
        <label class="nx-choice"><input type="checkbox" nxCheckbox checked /> Recordarme</label>
        <label class="nx-choice"><input type="checkbox" nxCheckbox shape="round" /> Completar tarea</label>
        <label class="nx-choice"><input type="checkbox" nxCheckbox indeterminate /> Seleccionar todo</label>
        <label class="nx-choice"><input type="checkbox" nxSwitch checked /> Todo el día</label>
        <label class="nx-choice"><input type="checkbox" nxSwitch disabled /> Avisos en este dispositivo</label>
      </div>
    `,
  }),
};

export default meta;

export const Controls: StoryObj = {};
