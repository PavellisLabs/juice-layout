import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceIcon, provideJuiceIcons } from '@juice-js/icons';
import { MATERIAL_ICON_ALIASES } from '@juice-js/layout';

/**
 * MATERIAL_ICON_ALIASES: every Material name the Consoles use, drawn with its lucide icon, so the choices can be checked at a glance.
 * The last tile is a name nobody registered: it draws the fallback (a dashed circle) instead of a blank.
 */
const NAMES = Object.keys(MATERIAL_ICON_ALIASES).sort();

const meta: Meta = {
  title: 'Layout/Material icon aliases',
  decorators: [
    moduleMetadata({ imports: [JuiceIcon] }),
    applicationConfig({ providers: [provideJuiceIcons(MATERIAL_ICON_ALIASES)] }),
  ],
};
export default meta;

export const Aliases: StoryObj = {
  render: () => ({
    props: { names: NAMES },
    template: `
      <ul class="mi-grid">
        @for (n of names; track n) {
          <li class="mi-tile"><juice-icon [name]="n" [size]="20" /><code>{{ n }}</code></li>
        }
        <li class="mi-tile mi-fallback"><juice-icon name="some_module_icon" [size]="20" /><code>unregistered: fallback</code></li>
      </ul>
      <style>
        .mi-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 190px), 1fr)); gap: 8px; margin: 0; padding: 0;
          list-style: none; font-family: var(--juice-font-sans); color: var(--juice-color-text); }
        .mi-tile { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--juice-color-border);
          border-radius: var(--juice-radius-md); background: var(--juice-color-surface); }
        .mi-tile code { font-family: var(--juice-font-mono); font-size: 12px; overflow-wrap: anywhere; }
        .mi-fallback { border-style: dashed; color: var(--juice-color-text-muted); }
      </style>`,
  }),
};
