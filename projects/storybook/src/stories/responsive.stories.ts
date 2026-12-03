import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import {
  JUICE_BREAKPOINTS, JUICE_CONTAINER_BREAKPOINTS, JUICE_MEDIA, JuiceButton, JuiceCheckbox, JuiceField, JuiceInput, JuiceResponsive,
} from '@juice-js/ui';

/** The breakpoints and pointer model, live: what this frame is now, and the same controls with mouse and with touch sizing. */
@Component({
  selector: 'juice-responsive-foundations',
  imports: [JuiceButton, JuiceCheckbox, JuiceField, JuiceInput],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="rf">
      <h2 class="rf-h">This frame</h2>
      <p class="rf-now" data-testid="now">
        <span class="rf-tag">{{ r.size() }}</span> viewport ·
        <span class="rf-tag">{{ r.pointer() }}</span> pointer{{ r.hybrid() ? ' (hybrid: follows the last input)' : '' }}
      </p>
      <div class="rf-scroll">
        <table class="rf-table">
          <thead><tr><th>Range</th><th>Width</th><th>Query (generated)</th></tr></thead>
          <tbody>
            <tr [class.rf-on]="r.mobile()"><td>Mobile</td><td>&lt; {{ bp.tablet }}px</td><td><code>{{ media.mobile }}</code></td></tr>
            <tr [class.rf-on]="r.tablet()"><td>Tablet</td><td>{{ bp.tablet }}–{{ bp.desktop - 1 }}px</td><td><code>{{ media.tablet }}</code></td></tr>
            <tr [class.rf-on]="r.desktop()"><td>Desktop</td><td>≥ {{ bp.desktop }}px</td><td><code>{{ media.desktop }}</code></td></tr>
          </tbody>
        </table>
      </div>
      <p class="rf-note">Container steps: sm {{ cbp.sm }}px, md {{ cbp.md }}px. One source: <code>BREAKPOINTS</code> in the design tokens.</p>

      <h2 class="rf-h">Same controls, two pointers</h2>
      <div class="rf-pair">
        @for (p of pointers; track p.id) {
          <div class="rf-region" [attr.data-pointer]="p.id" [attr.aria-label]="p.label" role="group">
            <h3 class="rf-sub">{{ p.label }}</h3>
            <juice-field label="Service"><input juiceInput value="checkout-api" /></juice-field>
            <label><input type="checkbox" juiceCheckbox checked /> Page on-call</label>
            <div class="rf-row">
              <button juiceButton variant="primary">Save</button>
              <button juiceButton>Cancel</button>
            </div>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .rf { font-family: var(--juice-font-sans); color: var(--juice-color-text); max-width: 960px; }
    .rf-h { font-size: 16px; font-weight: 600; margin: 0 0 8px; }
    .rf-sub { font-size: 14px; font-weight: 600; margin: 0; }
    .rf-now { margin: 0 0 12px; font-size: 14px; }
    .rf-tag { display: inline-block; padding: 0 8px; border-radius: 999px; background: var(--juice-color-accent-subtle); color: var(--juice-color-accent-emphasis); font-weight: 600; }
    .rf-scroll { overflow-x: auto; }
    .rf-table { border-collapse: collapse; font-size: 13px; width: 100%; }
    .rf-table th, .rf-table td { text-align: left; padding: 6px 12px 6px 0; border-bottom: 1px solid var(--juice-color-border); }
    .rf-table code { font-family: var(--juice-font-mono); font-size: 12px; font-variant-ligatures: none; }
    .rf-on td:first-child { color: var(--juice-color-accent-emphasis); font-weight: 600; }
    .rf-note { font-size: 13px; color: var(--juice-color-text-muted); margin: 8px 0 24px; }
    .rf-pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 16px; }
    .rf-region { display: flex; flex-direction: column; gap: 16px; padding: 16px; border: 1px solid var(--juice-color-border); border-radius: var(--juice-radius-lg); background: var(--juice-color-surface); }
    .rf-row { display: flex; flex-wrap: wrap; gap: 8px; }
  `,
})
class ResponsiveFoundations {
  protected readonly r = inject(JuiceResponsive);
  protected readonly bp = JUICE_BREAKPOINTS;
  protected readonly cbp = JUICE_CONTAINER_BREAKPOINTS;
  protected readonly media = JUICE_MEDIA;
  protected readonly pointers = [
    { id: 'fine', label: 'Mouse (data-pointer="fine")' },
    { id: 'touch', label: 'Touch (data-pointer="touch")' },
  ];
}

const meta: Meta = {
  title: 'Foundations/Responsive',
  decorators: [moduleMetadata({ imports: [ResponsiveFoundations] })],
  render: () => ({ template: `<juice-responsive-foundations />` }),
};
export default meta;

export const Desktop: StoryObj = { globals: { viewport: { value: 'desktop' } } };
export const Tablet: StoryObj = { globals: { viewport: { value: 'tablet' } } };
export const Mobile: StoryObj = { globals: { viewport: { value: 'mobile' } } };
