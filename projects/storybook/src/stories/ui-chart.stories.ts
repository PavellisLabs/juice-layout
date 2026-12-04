import { Component, ElementRef, afterNextRender, inject, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceChartFrame, JuiceChartState, chartTheme } from '@juice-js/ui';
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

const meta: Meta = { title: 'UI/Chart frame', decorators: [moduleMetadata({ imports: [StoryChart] })] };
export default meta;

export const States: StoryObj = { render: () => ({ template: themePanels(CHARTS) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(CHARTS) }),
};
