import type { StorybookConfig } from '@storybook/angular';

const config: StorybookConfig = {
  stories: ['../projects/storybook/src/**/*.stories.ts'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: { name: '@storybook/angular', options: {} },
  // Pavellis favicon (favicon.svg / .ico) and the manager logo.
  staticDirs: ['./public'],
};
export default config;
