import type { Meta, StoryObj } from '@storybook/angular';
import { NxBarChart } from './bar-chart';
import { NxDonutChart } from './donut-chart';
import { NxLollipopChart } from './lollipop-chart';

const euros = (value: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value / 100);

const meta: Meta = {
  title: 'Charts',
};

export default meta;

export const IncomeAndExpenses: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [NxBarChart] },
    props: {
      format: euros,
      series: [
        { label: 'Ingresos', color: 'var(--nx-chart-1)' },
        { label: 'Gastos', color: 'var(--nx-chart-2)' },
      ],
      groups: [
        { label: 'jul', values: [320000, 168000] },
        { label: 'ago', values: [300000, 182000] },
        { label: 'sept', values: [320000, 171000] },
        { label: 'oct', values: [310000, 193000] },
        { label: 'nov', values: [320000, 170000] },
        { label: 'dic', values: [320000, 168658] },
      ],
    },
    template: `
      <div style="max-width: 640px">
        <nx-bar-chart
          caption="Ingresos y gastos de los últimos 6 meses"
          categoryHeader="Mes"
          [series]="series"
          [groups]="groups"
          [format]="format"
        />
      </div>
    `,
  }),
};

export const ExpensesByCategory: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [NxDonutChart] },
    props: {
      format: euros,
      segments: [
        { label: 'Vivienda', value: 85000, color: 'var(--nx-chart-1)' },
        { label: 'Alimentación', value: 30580, color: 'var(--nx-chart-2)' },
        { label: 'Suministros', value: 17393, color: 'var(--nx-chart-3)' },
        { label: 'Transporte', value: 15883, color: 'var(--nx-chart-4)' },
        { label: 'Restaurantes', value: 8998, color: 'var(--nx-chart-5)' },
        { label: 'Otras', value: 10804, color: 'var(--nx-chart-6)' },
      ],
    },
    template: `
      <nx-donut-chart
        caption="Gastos por categoría"
        centerValue="1.686,58 €"
        centerLabel="Gastos"
        [segments]="segments"
        [format]="format"
      />
    `,
  }),
};

export const DailySpending: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [NxLollipopChart] },
    props: {
      format: euros,
      points: [12, 0, 46, 8, 63, 21, 5, 0, 18, 34, 0, 9].map((value, index) => ({
        label: String(index + 1),
        title: `${index + 1} de diciembre`,
        value: value * 100,
        highlight: index === 4,
        future: index > 8,
        showLabel: index % 3 === 0,
      })),
    },
    template: `
      <div style="max-width: 560px">
        <nx-lollipop-chart caption="Gasto diario" badgeText="Máximo: 63 €" [points]="points" [format]="format" />
      </div>
    `,
  }),
};
