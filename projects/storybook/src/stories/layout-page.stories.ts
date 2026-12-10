import { Component, ViewEncapsulation, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceCallout, JuiceCalloutSummary, JuiceDetail, JuiceDetailLayout, JuicePage, JuicePageHeaderSlot, JuiceShell } from '@juice-js/layout';
import { JuiceButton, JuiceTab, JuiceTabs, JuiceTruncate } from '@juice-js/ui';

/**
 * The layout contract (layout README "Layout"): the shell content is the one page scroll. A document page flows; a workspace page
 * sticks its header and fills the rest with a detail layout whose panes are named scroll regions; a callout caps its body.
 */
@Component({
  selector: 'layout-document-demo',
  imports: [JuiceShell, JuicePage, JuicePageHeaderSlot, JuiceTabs, JuiceTab],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="lp-frame">
      <juice-shell>
        <juice-page>
          <div juicePageHeader><h1 class="lp-title">checkout-api</h1></div>
          <juice-tabs label="Service" selected="overview">
            <juice-tab value="overview" label="Overview">
              @for (p of paragraphs; track $index) { <p class="lp-text">{{ p }}</p> }
            </juice-tab>
            <juice-tab value="operations" label="Operations">Operations</juice-tab>
            <juice-tab value="traces" label="Traces">Traces</juice-tab>
            <juice-tab value="logs" label="Logs">Logs</juice-tab>
            <juice-tab value="alerts" label="Alerts">Alerts</juice-tab>
            <juice-tab value="dependencies" label="Dependencies">Dependencies</juice-tab>
          </juice-tabs>
        </juice-page>
      </juice-shell>
    </div>
  `,
  styles: `
    .lp-frame { height: 100vh; font-family: var(--juice-font-sans); }
    .lp-title { margin: 0; font-size: var(--juice-text-xl); }
    .lp-text { color: var(--juice-color-text-muted); max-inline-size: 70ch; }
  `,
})
class DocumentDemo {
  readonly paragraphs = Array.from({ length: 30 }, (_, i) => `Paragraph ${i + 1}: the page flows and only the shell content scrolls.`);
}

interface Span { id: number; name: string; left: number; width: number; ms: number }

@Component({
  selector: 'layout-workspace-demo',
  imports: [JuiceShell, JuicePage, JuicePageHeaderSlot, JuiceDetailLayout, JuiceDetail, JuiceCallout, JuiceCalloutSummary, JuiceButton, JuiceTruncate],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="lp-frame">
      <juice-shell>
        <juice-page variant="workspace">
          <div juicePageHeader class="lp-head">
            <h1 class="lp-title">GET /orders/:id</h1>
            <span class="lp-muted">2,000 spans · 1.24 s</span>
          </div>
          <juice-callout tone="warn" label="Findings">
            <span juiceCalloutSummary>Findings · 12</span>
            @for (f of findings; track $index) { <p class="lp-text">{{ f }}</p> }
          </juice-callout>
          <juice-detail-layout [(detailOpen)]="open" mainLabel="Spans" detailLabel="Span detail">
            <div juiceDetailMain role="list" aria-label="Spans">
              @for (s of spans; track s.id) {
                <div class="lp-row" role="listitem">
                  <button type="button" class="lp-name" juiceTruncate (click)="pick(s)">{{ s.name }}</button>
                  <span class="lp-track"><span class="lp-bar" [style.left.%]="s.left" [style.width.%]="s.width"></span></span>
                  <span class="lp-value">{{ s.ms }} ms</span>
                </div>
              }
            </div>
            <ng-template juiceDetail>
              <div class="lp-detail">
                <div class="lp-detail-head"><h2 class="lp-title2">{{ picked().name }}</h2>
                  <button juiceButton variant="ghost" (click)="open.set(false)">Close</button></div>
                <dl class="lp-attrs">
                  @for (a of attributes; track a[0]) { <dt>{{ a[0] }}</dt><dd>{{ a[1] }}</dd> }
                </dl>
              </div>
            </ng-template>
          </juice-detail-layout>
        </juice-page>
      </juice-shell>
    </div>
  `,
  styles: `
    .lp-frame { height: 100vh; font-family: var(--juice-font-sans); }
    .lp-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: var(--juice-space-3); }
    .lp-title { margin: 0; font-size: var(--juice-text-xl); }
    /* A heading isn't focusable, so its full text can't live in a tooltip: it wraps. */
    .lp-title2 { margin: 0; font-size: var(--juice-text-lg); min-inline-size: 0; overflow-wrap: anywhere; }
    .lp-muted, .lp-text { color: var(--juice-color-text-muted); }
    .lp-text { margin: 0 0 var(--juice-space-2); }
    .lp-row { display: grid; grid-template-columns: minmax(0, 40%) minmax(0, 1fr) max-content; gap: var(--juice-space-2); align-items: center;
      min-block-size: 28px; border-block-end: 1px solid var(--juice-color-border); }
    .lp-name { all: unset; display: block; line-height: var(--juice-target-size); cursor: pointer; color: var(--juice-color-text); font-size: var(--juice-text-sm); }
    .lp-name:focus-visible { outline: 2px solid var(--juice-color-focus-ring); }
    .lp-track { position: relative; block-size: 8px; background: var(--juice-color-surface); }
    .lp-bar { position: absolute; inset-block: 0; background: var(--juice-color-accent); border-radius: 2px; }
    .lp-value { font-variant-numeric: tabular-nums; text-align: end; font-size: var(--juice-text-sm); }
    .lp-detail { padding: var(--juice-space-3); }
    .lp-detail-head { display: flex; align-items: center; gap: var(--juice-space-2); justify-content: space-between; }
    .lp-attrs { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: var(--juice-space-1) var(--juice-space-3); }
    .lp-attrs dd { margin: 0; overflow-wrap: anywhere; }
  `,
})
class WorkspaceDemo {
  readonly open = signal(true);
  readonly spans = Array.from({ length: 2000 }, (_, i) => {
    const width = 2 + ((i * 7) % 40);
    return {
      id: i,
      name: `orders-service ${i % 3 ? 'SELECT orders.* FROM orders WHERE orders.customer_id = $1 AND status IN ($2, $3)' : 'GET /inventory/items'} #${i}`,
      left: Math.min((i * 13) % 100, 100 - width),
      width,
      ms: ((i * 37) % 900) + 1,
    };
  });
  readonly picked = signal(this.spans[1]);
  readonly findings = Array.from({ length: 12 }, (_, i) => `Finding ${i + 1}: a span slower than its p95 by ${i + 2}x.`);
  readonly attributes: [string, string][] = [
    ['trace id', '4bf92f3577b34da6a3ce929d0e0e4736'],
    ['http.url', `https://Shop.Example.com:443/orders/${'a1b2c3'.repeat(40)}/?expand=lines&currency=EUR`],
    ['db.statement', 'SELECT orders.* FROM orders WHERE orders.customer_id = $1 AND status IN ($2, $3) ORDER BY created_at DESC LIMIT 50'],
    ['service.name', 'orders-service'],
  ];

  pick(s: Span) {
    this.picked.set(s);
    this.open.set(true);
  }
}

const meta: Meta = {
  title: 'Layout/Page',
  decorators: [moduleMetadata({ imports: [DocumentDemo, WorkspaceDemo] })],
  // The demos are whole pages in a shell: no Storybook padding, so the document itself never scrolls.
  parameters: { layout: 'fullscreen' },
};
export default meta;

export const DocumentPage: StoryObj = { render: () => ({ template: `<layout-document-demo />` }) };
export const DocumentPagePhone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: `<layout-document-demo />` }),
};
export const WorkspacePage: StoryObj = { render: () => ({ template: `<layout-workspace-demo />` }) };
export const WorkspacePageTablet: StoryObj = {
  globals: { viewport: { value: 'tablet' } },
  render: () => ({ template: `<layout-workspace-demo />` }),
};
