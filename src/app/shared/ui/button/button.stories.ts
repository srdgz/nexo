import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { Plus } from 'lucide';
import { NxIconButton } from '../icon-button/icon-button';
import { NxIcon } from '../icon/icon';
import { NxButton } from './button';

const meta: Meta<NxButton> = {
  title: 'UI/Button',
  component: NxButton,
  decorators: [moduleMetadata({ imports: [NxIcon, NxIconButton] })],
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  args: { variant: 'primary', size: 'md', block: false, loading: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `<button nx-button [variant]="variant" [size]="size" [block]="block" [loading]="loading" [disabled]="disabled">Guardar gasto</button>`,
  }),
};

export default meta;
type Story = StoryObj<NxButton>;

export const Primary: Story = {};

export const Secondary: Story = { args: { variant: 'secondary' } };

export const Loading: Story = { args: { loading: true } };

export const Variants: Story = {
  render: () => ({
    props: { plus: Plus },
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center">
        <button nx-button><svg nx-icon [icon]="plus" size="16"></svg> Nuevo</button>
        <button nx-button variant="secondary">Cancelar</button>
        <button nx-button variant="ghost">Ver más</button>
        <button nx-button variant="danger">Eliminar</button>
        <button nx-button size="sm">Pequeño</button>
        <button nx-button size="lg">Grande</button>
        <button nx-icon-button label="Añadir"><svg nx-icon [icon]="plus" size="18"></svg></button>
        <button nx-icon-button variant="filled" label="Añadir"><svg nx-icon [icon]="plus" size="18"></svg></button>
        <button nx-icon-button variant="outline" label="Añadir"><svg nx-icon [icon]="plus" size="18"></svg></button>
      </div>
    `,
  }),
};
