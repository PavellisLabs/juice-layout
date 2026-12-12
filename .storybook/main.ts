import type { StorybookConfig } from '@storybook/angular';

const config: StorybookConfig = {
  stories: ['../projects/storybook/src/introduction.mdx', '../projects/storybook/src/**/*.stories.ts'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs', 'storybook-addon-pseudo-states'],
  framework: { name: '@storybook/angular', options: {} },
  // Pavellis favicon (favicon.svg / .ico) and the manager logo.
  staticDirs: ['./public'],
  // @juice-js/core is marked side-effect free and Storybook bundles it from source, file by file: preview.ts's import of the String
  // helpers its menu uses (they only add to String.prototype) would be dropped. Published, they share MenuItem's bundle.
  webpackFinal: async (config) => {
    config.module?.rules?.push({ test: /[\\/]core[\\/]src[\\/]lib[\\/]extensions[\\/]/, sideEffects: true });
    return config;
  },
};
export default config;
