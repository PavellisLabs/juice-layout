import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceIconButton } from '@juice-js/ui';
import { JuiceIcon, provideJuiceIcons } from '@juice-js/icons';
import { Settings } from 'lucide';

const meta: Meta<JuiceButton> = {
  title: 'UI/Button',
  decorators: [
    moduleMetadata({ imports: [JuiceButton, JuiceIconButton, JuiceIcon] }),
    applicationConfig({ providers: [provideJuiceIcons({ settings: Settings })] }),
  ],
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
};
export default meta;
type S = StoryObj<{ variant: string; size: string; loading: boolean }>;

export const Playground: S = {
  args: { variant: 'primary', size: 'md', loading: false },
  render: (a) => ({ props: a, template: `<button juiceButton [variant]="variant" [size]="size" [loading]="loading">Save changes</button>` }),
};

export const Variants: S = {
  render: () => ({
    template: `<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">
      <button juiceButton variant="primary">Primary</button><button juiceButton>Secondary</button>
      <button juiceButton variant="ghost">Ghost</button><button juiceButton variant="danger">Danger</button>
      <button juiceButton disabled>Disabled</button></div>`,
  }),
};

export const Sizes: S = {
  render: () => ({
    template: `<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">
      <button juiceButton variant="primary" size="sm">Small</button><button juiceButton variant="primary">Medium</button><button juiceButton variant="primary" size="lg">Large</button></div>`,
  }),
};

export const Loading: S = { render: () => ({ template: `<button juiceButton variant="primary" loading>Saving</button>` }) };

export const AsLink: S = { render: () => ({ template: `<a juiceButton variant="primary" href="#top">Link button</a>` }) };

export const IconButton: S = {
  render: () => ({ template: `<button juiceIconButton aria-label="Settings"><juice-icon name="settings" /></button>` }),
};
