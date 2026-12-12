import type { Preview } from '@storybook/angular';
// The String helpers @juice-js/core's menu uses (side effects only: the webpack rule in main.ts keeps them).
import '../projects/juice-js/core/src/lib/extensions/string.extensions';

type Mode = 'light' | 'dark' | 'system';

/** Writes the same attributes ThemeService writes, on <html> only. */
function apply(mode: Mode, accent: string, density: string, pointer: string): void {
  const root = document.documentElement;
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.setAttribute('data-theme', dark ? 'dark' : 'light');
  root.setAttribute('data-accent', accent);
  root.setAttribute('data-density', density);
  // auto: the device decides (pointer: coarse); touch or fine force it, as provideJuiceResponsive({ pointer }) does.
  if (pointer === 'touch' || pointer === 'fine') root.setAttribute('data-pointer', pointer);
  else root.removeAttribute('data-pointer');
}

/** The widths the responsive work is checked at (the breakpoints come from @juice-js/design-tokens: 768 and 1024). */
const VIEWPORTS = {
  mobileFloor: { name: 'Mobile 320 (floor)', styles: { width: '320px', height: '640px' }, type: 'mobile' },
  mobile360: { name: 'Mobile 360', styles: { width: '360px', height: '740px' }, type: 'mobile' },
  mobile: { name: 'Mobile 375', styles: { width: '375px', height: '812px' }, type: 'mobile' },
  tablet: { name: 'Tablet 768', styles: { width: '768px', height: '1024px' }, type: 'tablet' },
  tabletLandscape: { name: 'Tablet 1023', styles: { width: '1023px', height: '768px' }, type: 'tablet' },
  desktop: { name: 'Desktop 1440', styles: { width: '1440px', height: '900px' }, type: 'desktop' },
};

const preview: Preview = {
  globalTypes: {
    mode: {
      description: 'Colour mode',
      toolbar: { title: 'Mode', icon: 'mirror', dynamicTitle: true, items: ['light', 'dark', 'system'] },
    },
    accent: {
      description: 'Accent',
      toolbar: { title: 'Accent', icon: 'paintbrush', dynamicTitle: true, items: ['pavellis', 'indigo', 'teal', 'violet'] },
    },
    density: {
      description: 'Density',
      toolbar: { title: 'Density', icon: 'component', dynamicTitle: true, items: ['compact', 'default', 'comfortable'] },
    },
    pointer: {
      description: 'Pointer: touch sizing (44px targets, 16px inputs) or mouse sizing; auto follows the device',
      toolbar: { title: 'Pointer', icon: 'pointerhand', dynamicTitle: true, items: ['auto', 'touch', 'fine'] },
    },
  },
  initialGlobals: { mode: 'light', accent: 'pavellis', density: 'default', pointer: 'auto' },
  decorators: [
    (story, context) => {
      apply(context.globals['mode'] as Mode, context.globals['accent'] as string, context.globals['density'] as string, context.globals['pointer'] as string);
      return story();
    },
  ],
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
    viewport: { options: VIEWPORTS },
  },
};
export default preview;
