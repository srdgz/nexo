import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { NxCard, NxCardHeader } from './card';

const meta: Meta<NxCard> = {
  title: 'UI/Card',
  component: NxCard,
  decorators: [moduleMetadata({ imports: [NxCardHeader] })],
  argTypes: { variant: { control: 'inline-radio', options: ['default', 'muted', 'highlight'] } },
  args: { variant: 'default' },
  render: (args) => ({
    props: args,
    template: `
      <nx-card [variant]="variant" style="max-width: 420px">
        <nx-card-header heading="Mayores gastos del mes" />
        <p>Alquiler, factura de la luz y supermercado.</p>
      </nx-card>
    `,
  }),
};

export default meta;
type Story = StoryObj<NxCard>;

export const Default: Story = {};

export const Muted: Story = { args: { variant: 'muted' } };

export const Highlight: Story = { args: { variant: 'highlight' } };
