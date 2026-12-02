import { importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { type Decorator, type Preview, applicationConfig } from '@storybook/angular';
import { provideTestI18n } from '../src/testing/i18n';

const withTheme: Decorator = (story, context) => {
  const theme = context.globals['theme'] as string | undefined;
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.setAttribute('data-theme', theme);
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  return story();
};

const preview: Preview = {
  decorators: [
    applicationConfig({
      providers: [
        importProvidersFrom(provideTestI18n()),
        provideRouter([{ path: '**', children: [] }]),
      ],
    }),
    withTheme,
  ],
  globalTypes: {
    theme: {
      description: 'Tema',
      toolbar: {
        title: 'Tema',
        icon: 'contrast',
        items: [
          { value: 'system', title: 'Sistema' },
          { value: 'light', title: 'Claro' },
          { value: 'dark', title: 'Oscuro' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    controls: { expanded: true },
    a11y: { test: 'error' },
  },
  tags: ['autodocs'],
};

export default preview;
