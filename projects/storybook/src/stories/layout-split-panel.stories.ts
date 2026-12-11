import { Component, ViewEncapsulation, input } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceSplitPanel } from '@juice-js/layout';

/**
 * juice-split-panel: drag the separator, or focus it and use the arrow keys, Home and End; double-click or Enter puts the split back.
 * With a storageKey the split is remembered in this browser. Stacked, for a layout too narrow to split, the panes follow each other.
 * With minSize each pane keeps that many pixels: in a narrow frame the 62/38 split shows clamped, and the separator's value with it.
 */
@Component({
  selector: 'juice-split-panel-demo',
  imports: [JuiceSplitPanel],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="spl-frame" [attr.dir]="dir()" [style.max-width.px]="width()">
      <juice-split-panel label="Resize the span detail" controls="spl-start" [storageKey]="storageKey()" [stacked]="stacked()" [min]="25" [minSize]="minSize()"
        [orientation]="orientation()" [sizes]="[62, 38]">
        <section juiceSplitStart id="spl-start" class="spl-pane" aria-label="Spans"><h2>Spans</h2><p>The waterfall gets the larger share.</p></section>
        <section juiceSplitEnd class="spl-pane" aria-label="Span detail"><h2>Span detail</h2><p>Attributes, events and links.</p></section>
      </juice-split-panel>
    </div>
  `,
  styles: `
    .spl-frame { height: 260px; border: 1px solid var(--juice-color-border); font-family: var(--juice-font-sans); color: var(--juice-color-text); }
    .spl-pane { padding: var(--juice-space-4); }
    .spl-pane h2 { margin: 0 0 var(--juice-space-2); font-size: var(--juice-text-md); }
    .spl-pane p { margin: 0; font-size: var(--juice-text-sm); color: var(--juice-color-text-muted); }
  `,
})
class SplitPanelDemo {
  readonly storageKey = input<string | null>(null);
  readonly stacked = input(false);
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly dir = input<'ltr' | 'rtl'>('ltr');
  readonly minSize = input(0);
  readonly width = input<number | null>(null);
}

const meta: Meta = {
  title: 'Layout/Split panel',
  decorators: [moduleMetadata({ imports: [SplitPanelDemo] })],
};
export default meta;

export const Default: StoryObj = { render: () => ({ template: `<juice-split-panel-demo />` }) };
export const Persisted: StoryObj = { render: () => ({ template: `<juice-split-panel-demo storageKey="storybook.split-panel" />` }) };
export const Stacked: StoryObj = {
  globals: { viewport: { value: 'mobile' } },
  render: () => ({ template: `<juice-split-panel-demo [stacked]="true" />` }),
};
export const RightToLeft: StoryObj = { render: () => ({ template: `<juice-split-panel-demo dir="rtl" />` }) };
export const PixelMinimum: StoryObj = { render: () => ({ template: `<juice-split-panel-demo [minSize]="280" [width]="640" />` }) };
export const Vertical: StoryObj = { render: () => ({ template: `<juice-split-panel-demo orientation="vertical" />` }) };
