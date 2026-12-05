import { Component, ElementRef, afterNextRender, inject, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceChartFrame, JuiceChartState, JuiceChartTheme, JuicePopover, chartTheme } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const DATA = [[3, 4, 3, 5, 6, 5, 7], [2, 2, 3, 2, 4, 3, 3], [1, 1, 1, 2, 1, 2, 2]];

/** A stand-in for a chart library: three lines in the theme's series colours, read with chartTheme(). */
@Component({
  selector: 'story-lines',
  template: `<svg viewBox="0 0 120 60" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
    @for (y of [15, 30, 45]; track y) { <line x1="0" x2="120" [attr.y1]="y" [attr.y2]="y" [attr.stroke]="grid()" stroke-width="0.5" /> }
    @for (line of lines(); track $index) { <polyline fill="none" stroke-width="2" vector-effect="non-scaling-stroke" [attr.stroke]="line.color" [attr.points]="line.points" /> }
  </svg>`,
})
class StoryLines {
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  protected readonly grid = signal('');
  protected readonly lines = signal<{ color: string; points: string }[]>([]);
  constructor() {
    afterNextRender(() => {
      const theme = chartTheme(this.host);
      this.grid.set(theme.grid);
      this.lines.set(DATA.map((d, i) => ({ color: theme.series[i], points: d.map((v, x) => `${x * 20},${60 - v * 8}`).join(' ') })));
    });
  }
}

@Component({
  selector: 'story-chart',
  imports: [JuiceChartFrame, StoryLines],
  template: `<juice-chart-frame [label]="label()" [state]="state()" summary="Ba dịch vụ; yêu cầu tăng dần trong giờ qua."><story-lines /></juice-chart-frame>`,
})
class StoryChart {
  readonly label = input('');
  readonly state = input<JuiceChartState>('ready');
}

const CHARTS = `
  <div style="display:grid;gap:16px">
    <story-chart label="Yêu cầu mỗi giây, {theme}" />
    <story-chart label="Đang tải, {theme}" state="loading" />
    <story-chart label="Không có dữ liệu, {theme}" state="empty" />
  </div>`;

/**
 * A normal range with its centre, a series that leaves it (▲, a shape, not a colour), and a change marker: drawn with the chart
 * furniture colours from chartTheme(). The caption carries a state; "Changes" opens the changes in a popover.
 */
@Component({
  selector: 'story-band',
  imports: [JuiceChartFrame, JuiceButton, JuicePopover],
  template: `
    <juice-chart-frame [label]="label()" summary="Error rate, last hour. Now 2.1%, normal 0.4% ± 0.1%. Above the normal range since 14:40. 1 release.">
      <span juiceChartMeta class="sb-meta">Learning · 3 of 7 days</span>
      <button juiceButton juiceChartActions [juicePopover]="changes">Changes (1)</button>
      @if (t(); as t) {
        <svg viewBox="0 0 120 60" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
          <polygon [attr.fill]="t.band" points="0,40 120,40 120,52 0,52" />
          <line x1="0" x2="120" y1="40" y2="40" [attr.stroke]="t.bandEdge" vector-effect="non-scaling-stroke" />
          <line x1="0" x2="120" y1="52" y2="52" [attr.stroke]="t.bandEdge" vector-effect="non-scaling-stroke" />
          <line x1="0" x2="120" y1="46" y2="46" [attr.stroke]="t.reference" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" />
          <line x1="70" x2="70" y1="0" y2="60" [attr.stroke]="t.marker" vector-effect="non-scaling-stroke" />
          <polyline fill="none" stroke-width="2" vector-effect="non-scaling-stroke" [attr.stroke]="t.series[0]" points="0,46 20,47 40,45 60,46 80,30 100,18 120,14" />
        </svg>
        <span class="sb-glyph" [style.color]="t.marker" style="left:58%">◆</span>
        @for (x of [66, 83, 100]; track x) { <span class="sb-out" [style.color]="t.series[0]" [style.left.%]="x - 2">▲</span> }
      }
    </juice-chart-frame>
    <ng-template #changes><p style="margin:0">14:02 · <a href="#release">Release 1.4.2 → 1.5.0</a></p></ng-template>
  `,
  styles: `
    :host { display: block; }
    .sb-meta { padding: 0 6px; border-radius: 999px; background: var(--juice-color-neutral-tint); color: var(--juice-color-neutral-emphasis); font-weight: 400; }
    .sb-glyph, .sb-out { position: absolute; top: 0; font-size: 12px; line-height: 1; }
    .sb-out { top: 12%; font-size: 10px; }
  `,
})
class StoryBand {
  readonly label = input('');
  private readonly host = inject(ElementRef).nativeElement as HTMLElement;
  protected readonly t = signal<JuiceChartTheme | null>(null);
  constructor() {
    afterNextRender(() => this.t.set(chartTheme(this.host)));
  }
}

const meta: Meta = { title: 'UI/Chart frame', decorators: [moduleMetadata({ imports: [StoryChart, StoryBand] })] };
export default meta;

export const States: StoryObj = { render: () => ({ template: themePanels(CHARTS) }) };
/** The chart furniture tokens in both modes, a caption state, and an action (it opens a popover). */
export const BandAndMarkers: StoryObj = {
  render: () => ({ template: themePanels('<story-band label="Error rate, {theme}" />') }),
  play: async ({ canvasElement }) => {
    for (const frame of Array.from(canvasElement.querySelectorAll('juice-chart-frame'))) {
      const t = chartTheme(frame);
      for (const [k, v] of Object.entries({ band: t.band, bandEdge: t.bandEdge, reference: t.reference, marker: t.marker, crosshair: t.crosshair })) {
        if (!/^#[0-9a-f]{6}$/.test(v)) throw new Error(`chartTheme().${k} is ${v}`);
      }
      if (!frame.querySelector('figcaption [juiceChartMeta]')) throw new Error('the meta is not in the caption');
    }
  },
};

export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(CHARTS) }),
};
