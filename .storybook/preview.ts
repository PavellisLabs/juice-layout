import type { Preview } from '@storybook/angular';

type Mode = 'light' | 'dark' | 'system';

/** Writes the same attributes ThemeService writes, on <html> only. */
function apply(mode: Mode, accent: string, density: string): void {
  const root = document.documentElement;
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  root.setAttribute('data-accent', accent);
  root.setAttribute('data-density', density);
}

const preview: Preview = {
  globalTypes: {
    mode: {
      description: 'Colour mode',
      toolbar: { title: 'Mode', icon: 'mirror', dynamicTitle: true, items: ['light', 'dark', 'system'] },
    },
    accent: {
      description: 'Accent',
      toolbar: { title: 'Accent', icon: 'paintbrush', dynamicTitle: true, items: ['indigo', 'teal', 'violet'] },
    },
    density: {
      description: 'Density',
      toolbar: { title: 'Density', icon: 'component', dynamicTitle: true, items: ['compact', 'default', 'comfortable'] },
    },
  },
  initialGlobals: { mode: 'light', accent: 'indigo', density: 'default' },
  decorators: [
    (story, context) => {
      apply(context.globals['mode'] as Mode, context.globals['accent'] as string, context.globals['density'] as string);
      return story();
    },
  ],
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
  },
};
export default preview;
