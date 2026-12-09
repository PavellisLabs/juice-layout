import type { Meta, StoryObj } from '@storybook/angular';

const meta: Meta = { title: 'Tokens/Colour' };
export default meta;

const NAMES = [
  'bg', 'surface', 'surface-raised', 'surface-sunken', 'overlay', 'border', 'border-strong', 'text', 'text-muted', 'text-subtle',
  'text-on-accent', 'accent', 'accent-hover', 'accent-active', 'accent-subtle', 'focus-ring', 'ok', 'warn', 'bad', 'info',
  'ok-subtle', 'warn-subtle', 'bad-subtle', 'info-subtle', 'disabled-bg', 'disabled-text',
];
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** Tier 2 semantic colours (light-dark pairs): switch mode and accent in the toolbar. */
export const Semantic: StoryObj = {
  render: () => ({
    props: { names: NAMES },
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">
        @for (n of names; track n) {
          <div style="font-size:12px;color:var(--juice-color-text)">
            <div [style.background]="'var(--juice-color-' + n + ')'" style="height:48px;border-radius:6px;border:1px solid var(--juice-color-border)"></div>
            {{ n }}
          </div>
        }
      </div>`,
  }),
};

/** Tier 1 ramps. The accent ramp follows the toolbar accent. */
export const Ramps: StoryObj = {
  render: () => ({
    props: { steps: STEPS, ramps: ['accent', 'neutral', 'pavellis', 'indigo', 'teal', 'violet', 'green', 'amber', 'red', 'blue'] },
    template: `
      @for (r of ramps; track r) {
        <div style="font-size:12px;color:var(--juice-color-text);margin-bottom:8px">{{ r }}
          <div style="display:flex">
            @for (s of steps; track s) {
              <div [style.background]="'var(--juice-ref-' + r + '-' + s + ')'" style="width:44px;height:32px"></div>
            }
          </div>
        </div>
      }`,
  }),
};
