import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// Pavellis brand (pavellis-brand-tokens.css): ink, signal teal, paper, slate; Inter.
addons.setConfig({
  theme: create({
    base: 'dark',
    brandTitle: 'Pavellis / Juice UI',
    brandUrl: 'https://github.com/PavellisLabs/juice-layout',
    brandImage: './pavellis-juice-ui.svg',
    brandTarget: '_self',
    colorPrimary: '#25B9A7',
    colorSecondary: '#25B9A7',
    appBg: '#0d1e31',
    appContentBg: '#10243A',
    appPreviewBg: '#F4F5F1',
    appBorderColor: '#1f3a52',
    barBg: '#10243A',
    barSelectedColor: '#57E0C4',
    barTextColor: '#c0d0d3',
    textColor: '#F4F5F1',
    textMutedColor: '#87939A',
    fontBase: "Inter, 'Segoe UI', system-ui, sans-serif",
    fontCode: "'JetBrains Mono', ui-monospace, monospace",
  }),
});
