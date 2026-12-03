import { Component, ViewEncapsulation, input } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceSidePanel } from '@juice-js/layout';
import { JuiceButton, JuiceField, JuiceInput } from '@juice-js/ui';

/**
 * juice-side-panel per workspace: on a phone `mobile="sheet"` (the default) fills the screen and `mobile="drawer"` is a column of at
 * most 320px with the page beside it (the navigation menu); a tablet caps it at 80% of the screen; a desktop uses `width` (max 480).
 */
@Component({
  selector: 'juice-side-panel-demo',
  imports: [JuiceSidePanel, JuiceButton, JuiceField, JuiceInput],
  encapsulation: ViewEncapsulation.None,
  template: `
    <p class="sp-lede">The page behind the panel.</p>
    <juice-side-panel [open]="true" [mobile]="mobile()" [width]="420" side="end" label="Edit alert rule">
      <div class="sp-body">
        <h2 class="sp-title">Edit alert rule</h2>
        <juice-field label="Rule name"><input juiceInput value="checkout-api error rate" /></juice-field>
        <div class="sp-actions"><button juiceButton variant="primary">Save</button><button juiceButton variant="ghost">Cancel</button></div>
      </div>
    </juice-side-panel>
  `,
  styles: `
    .sp-lede { font: 14px var(--juice-font-sans); color: var(--juice-color-text-muted); }
    .sp-body { display: flex; flex-direction: column; gap: 20px; padding: 20px 24px; font-family: var(--juice-font-sans); }
    .sp-title { margin: 0; font-size: 16px; font-weight: 600; }
    .sp-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  `,
})
class SidePanelDemo {
  readonly mobile = input<'sheet' | 'drawer'>('sheet');
}

const meta: Meta = {
  title: 'Layout/Side panel',
  decorators: [moduleMetadata({ imports: [SidePanelDemo] })],
};
export default meta;

export const SheetPhone: StoryObj = {
  globals: { viewport: { value: 'mobile' } },
  render: () => ({ template: `<juice-side-panel-demo mobile="sheet" />` }),
};
export const DrawerPhone: StoryObj = {
  globals: { viewport: { value: 'mobile' } },
  render: () => ({ template: `<juice-side-panel-demo mobile="drawer" />` }),
};
export const Tablet: StoryObj = {
  globals: { viewport: { value: 'tablet' } },
  render: () => ({ template: `<juice-side-panel-demo />` }),
};
export const Desktop: StoryObj = {
  globals: { viewport: { value: 'desktop' } },
  render: () => ({ template: `<juice-side-panel-demo />` }),
};
