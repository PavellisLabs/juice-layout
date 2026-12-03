import type { Meta, StoryObj } from '@storybook/angular';

const meta: Meta = { title: 'Tokens/Scale' };
export default meta;

const LABEL = 'font-size:12px;color:var(--juice-color-text);margin:16px 0 8px';

export const Spacing: StoryObj = {
  render: () => ({
    props: { sizes: ['0', '0-5', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16'] },
    template: `
      @for (s of sizes; track s) {
        <div style="display:flex;align-items:center;gap:12px;font-size:12px;color:var(--juice-color-text);margin-bottom:4px">
          <span style="width:56px">space-{{ s }}</span>
          <div [style.width]="'var(--juice-space-' + s + ')'" style="height:12px;background:var(--juice-color-accent)"></div>
        </div>
      }`,
  }),
};

export const Radius: StoryObj = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg', 'xl', 'full'] },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:16px">
        @for (s of sizes; track s) {
          <div style="font-size:12px;color:var(--juice-color-text);text-align:center">
            <div [style.border-radius]="'var(--juice-radius-' + s + ')'" style="width:64px;height:64px;background:var(--juice-color-accent-subtle);border:2px solid var(--juice-color-accent)"></div>{{ s }}
          </div>
        }
      </div>`,
  }),
};

export const Shadow: StoryObj = {
  render: () => ({
    props: { sizes: ['0', '1', '2', '3', 'overlay'] },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:24px;padding:16px">
        @for (s of sizes; track s) {
          <div [style.box-shadow]="'var(--juice-shadow-' + s + ')'" style="width:96px;height:64px;border-radius:8px;background:var(--juice-color-surface-raised);color:var(--juice-color-text);font-size:12px;display:grid;place-items:center">shadow-{{ s }}</div>
        }
      </div>`,
  }),
};

export const Motion: StoryObj = {
  render: () => ({
    props: { durations: ['fast', 'normal', 'slow'], eases: ['standard', 'emphasized', 'exit'] },
    template: `
      <p style="${LABEL}">Hover a bar to see each duration.</p>
      @for (d of durations; track d) {
        <div style="font-size:12px;color:var(--juice-color-text);margin-bottom:6px">duration-{{ d }}
          <div style="width:240px;background:var(--juice-color-surface-sunken)">
            <div class="m" [style.transition]="'width var(--juice-duration-' + d + ') var(--juice-ease-standard)'" style="width:20%;height:10px;background:var(--juice-color-accent)" (mouseenter)="$any($event.target).style.width='100%'" (mouseleave)="$any($event.target).style.width='20%'"></div>
          </div>
        </div>
      }
      <p style="${LABEL}">Easings: {{ eases.join(', ') }}</p>`,
  }),
};

export const Typography: StoryObj = {
  render: () => ({
    props: { sizes: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'], weights: ['regular', 'medium', 'semibold'] },
    template: `
      @for (s of sizes; track s) {
        <div [style.font-size]="'var(--juice-text-' + s + ')'" [style.line-height]="'var(--juice-leading-' + s + ')'" style="color:var(--juice-color-text);font-family:var(--juice-font-sans)">text-{{ s }}: The quick brown fox</div>
      }
      @for (w of weights; track w) {
        <div [style.font-weight]="'var(--juice-weight-' + w + ')'" style="color:var(--juice-color-text)">weight-{{ w }}</div>
      }
      <div style="font-family:var(--juice-font-mono);color:var(--juice-color-text)">font-mono: 0123456789 {{ '{ }' }}</div>`,
  }),
};

export const ControlHeightAndLayers: StoryObj = {
  render: () => ({
    props: { sizes: ['sm', 'md', 'lg'], layers: ['dropdown', 'overlay', 'modal', 'toast'] },
    template: `
      @for (s of sizes; track s) {
        <div [style.height]="'var(--juice-control-height-' + s + ')'" style="display:flex;align-items:center;padding:0 12px;margin-bottom:8px;width:240px;border:1px solid var(--juice-color-border-strong);border-radius:6px;font-size:12px;color:var(--juice-color-text)">control-height-{{ s }}</div>
      }
      <p style="${LABEL}">Layers (z-index): @for (l of layers; track l) {<code>{{ l }} </code>}</p>`,
  }),
};
