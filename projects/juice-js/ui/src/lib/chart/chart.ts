import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';
import { JuiceVisuallyHidden } from '../core/visually-hidden';
import { JuiceSpinner } from '../feedback/feedback';

export type JuiceChartState = 'ready' | 'loading' | 'empty' | 'error';

/**
 * A chart's frame: caption, a fixed-height plot (nothing shifts while it loads) and its loading, empty and error states. Draw any
 * chart library into the content with `chartTheme()`; `summary` tells screen readers what the chart shows. An element marked
 * `juiceChartMeta` joins the caption (a state such as "Learning"); one marked `juiceChartActions` sits at the caption's end.
 */
@Component({
  selector: 'juice-chart-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceSpinner, JuiceVisuallyHidden],
  template: `
    <figure class="juice-chart">
      <figcaption class="juice-chart__label">{{ label() }}<ng-content select="[juiceChartMeta]" /></figcaption>
      <div class="juice-chart__actions"><ng-content select="[juiceChartActions]" /></div>
      <div class="juice-chart__body">
        <div class="juice-chart__plot" [class.juice-chart__plot--hidden]="state() !== 'ready'"><ng-content /></div>
        @switch (state()) {
          @case ('loading') { <juice-spinner class="juice-chart__state" size="lg" [label]="label()" /> }
          @case ('empty') { <p class="juice-chart__state">{{ emptyText() }}</p> }
          @case ('error') { <p class="juice-chart__state" role="alert">{{ errorText() }}</p> }
        }
      </div>
      @if (summary()) { <p juiceVisuallyHidden>{{ summary() }}</p> }
    </figure>
  `,
  styles: `
    juice-chart-frame { display: block; container-type: inline-size; }
    .juice-chart { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: var(--juice-space-2); margin: 0; }
    .juice-chart__label {
      display: flex; flex-wrap: wrap; align-items: center; gap: var(--juice-space-2);
      color: var(--juice-color-text); font-size: var(--juice-text-sm); font-weight: var(--juice-weight-medium);
    }
    .juice-chart__actions { display: flex; gap: var(--juice-space-1); }
    .juice-chart__body { grid-column: 1 / -1; position: relative; block-size: var(--juice-chart-height); }
    .juice-chart__plot { block-size: 100%; }
    .juice-chart__plot--hidden { visibility: hidden; }
    .juice-chart__state {
      position: absolute; inset: 0; display: grid; place-items: center; margin: 0; color: var(--juice-chart-text); font-size: var(--juice-text-sm);
    }
    juice-progress.juice-chart__state { inset: auto 0 50%; }
    @container (width < 30em) { .juice-chart__body { block-size: var(--juice-chart-height-compact); } }
  `,
})
export class JuiceChartFrame {
  readonly label = input.required<string>();
  readonly state = input<JuiceChartState>('ready');
  readonly summary = input('');
  readonly emptyText = input('No data in this window');
  readonly errorText = input('The chart could not be loaded');
}

/** The theme's chart colours as #rrggbb, for libraries that cannot read CSS (`light-dark()`, custom properties). */
export interface JuiceChartTheme {
  text: string;
  grid: string;
  series: string[];
  /** A normal range's fill, its edges and its centre line. */
  band: string;
  bandEdge: string;
  reference: string;
  /** A change marker's line and glyph. */
  marker: string;
  crosshair: string;
}

const SERIES = ['--juice-color-chart-1', '--juice-color-chart-2', '--juice-color-chart-3', '--juice-color-chart-4', '--juice-color-chart-5'];
let probe: HTMLElement | null = null;
let canvas: HTMLCanvasElement | null = null;

/** Resolves the chart tokens where `element` is (its light or dark scheme). Call it on each repaint; it reuses one probe. */
export function chartTheme(element: Element): JuiceChartTheme {
  probe ??= Object.assign(document.createElement('span'), { hidden: true });
  canvas ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
  const pixel = canvas.getContext('2d', { willReadFrequently: true }); // the same context each call
  element.appendChild(probe);
  const read = (name: string) => {
    probe!.style.color = `var(${name})`;
    if (!pixel) return getComputedStyle(probe!).color; // no 2D canvas (jsdom, a server): the colour as the browser gives it
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = getComputedStyle(probe!).color; // the browser may write it as color(srgb …): a pixel normalises it
    pixel.fillRect(0, 0, 1, 1);
    const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  };
  const theme = {
    text: read('--juice-chart-text'), grid: read('--juice-chart-grid'), series: SERIES.map(read),
    band: read('--juice-color-chart-band'), bandEdge: read('--juice-color-chart-band-edge'), reference: read('--juice-color-chart-reference'),
    marker: read('--juice-color-chart-marker'), crosshair: read('--juice-color-chart-crosshair'),
  };
  probe.remove();
  return theme;
}
