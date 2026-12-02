import type { Meta, StoryObj } from '@storybook/angular';
import { NxMoneyInput } from '../money-input/money-input';
import { NxField, NxInput } from './field';

const meta: Meta<NxField> = {
  title: 'UI/Field',
  component: NxField,
  args: {
    label: 'Descripción',
    hint: 'Aparece en la lista de movimientos.',
    error: null,
    optional: true,
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [NxInput, NxMoneyInput] },
    template: `
      <div style="display: grid; gap: 16px; max-width: 360px">
        <nx-field [label]="label" [hint]="hint" [error]="error" [optional]="optional">
          <input nxInput type="text" value="Entradas del concierto" />
        </nx-field>
        <nx-field label="Importe">
          <nx-money-input size="lg" [value]="42.5" />
        </nx-field>
        <nx-field label="Categoría">
          <select nxInput>
            <option>Ocio</option>
            <option>Alimentación</option>
          </select>
        </nx-field>
      </div>
    `,
  }),
};

export default meta;
type Story = StoryObj<NxField>;

export const Default: Story = {};

export const WithError: Story = {
  args: { label: 'Título', hint: null, error: 'Escribe un título.', optional: false },
};
