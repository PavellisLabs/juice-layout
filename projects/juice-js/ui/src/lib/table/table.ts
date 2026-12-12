import {
  ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, ViewEncapsulation, afterNextRender, booleanAttribute, inject, input,
  signal,
} from '@angular/core';
import { JuiceOverflowTabStop } from '../core/overflow-tab-stop';
import { loadStyles } from '../core/style-loader';

@Component({
  selector: 'juice-table-styles',
  template: '',
  styles: `
    table.juice-table {
      inline-size: 100%; border-collapse: separate; border-spacing: 0; color: var(--juice-color-text);
      font-size: var(--juice-table-font-size); font-variant-numeric: tabular-nums;
    }
    .juice-table th, .juice-table td {
      padding: var(--juice-table-padding-y) var(--juice-table-padding-x); border-block-end: 1px solid var(--juice-table-border);
      text-align: start; vertical-align: top;
    }
    .juice-table th { color: var(--juice-table-header-fg); font-weight: var(--juice-weight-medium); white-space: nowrap; }
    .juice-table tbody tr:hover > * { background: var(--juice-table-hover-bg); }
    .juice-table [juiceNum] { text-align: end; }

    juice-table-scroll {
      display: block; overflow: auto; background-color: var(--juice-table-bg);
      /* Edge shadows while more is off-screen: the covers scroll with the content, the shadows stay at the edges. */
      background-image: linear-gradient(to right, var(--juice-table-bg) 30%, transparent), linear-gradient(to left, var(--juice-table-bg) 30%, transparent),
        radial-gradient(farthest-side at 0 50%, var(--juice-table-edge-shadow), transparent),
        radial-gradient(farthest-side at 100% 50%, var(--juice-table-edge-shadow), transparent);
      background-position: left, right, left, right;
      background-size: 2.5rem 100%, 2.5rem 100%, 0.75rem 100%, 0.75rem 100%;
      background-repeat: no-repeat;
      background-attachment: local, local, scroll, scroll;
    }
    juice-table-scroll:focus-visible { outline: 2px solid var(--juice-table-focus-ring); outline-offset: 2px; }
    /* The header sticks within the region: give it a max-block-size for long tables. */
    juice-table-scroll .juice-table thead th { position: sticky; inset-block-start: 0; z-index: 1; background: var(--juice-table-bg); }
    juice-table-scroll.juice-table-scroll--sticky-first .juice-table :is(th, td):first-child {
      position: sticky; inset-inline-start: 0; z-index: 1; background: var(--juice-table-bg);
    }
    juice-table-scroll.juice-table-scroll--sticky-first .juice-table tbody tr:hover > :first-child { background: var(--juice-table-hover-bg); }
    juice-table-scroll.juice-table-scroll--sticky-first .juice-table thead th:first-child { z-index: 2; }
    /*
     * The sticky header is opaque (rows scroll under it), so it covers the edge shadows. A strip over it, pinned to the region's visible
     * box, draws them again, each grown with the sideways scroll (none at that end). Without scroll timelines (Firefox) the header
     * stays as it was. With a sticky first column only the end shadow: that column covers the start one on every row.
     */
    @supports (animation-timeline: scroll()) {
      juice-table-scroll:has(> .juice-table > thead)::before {
        content: ''; display: block; position: sticky; inset-block-start: 0; inset-inline-start: 0; z-index: 3; pointer-events: none;
        inline-size: 100%; font-size: var(--juice-table-font-size);
        block-size: calc(2 * var(--juice-table-padding-y) + 1lh + 1px); margin-block-end: calc(-2 * var(--juice-table-padding-y) - 1lh - 1px);
        background-image: radial-gradient(farthest-side at 0 50%, var(--juice-table-edge-shadow), transparent),
          radial-gradient(farthest-side at 100% 50%, var(--juice-table-edge-shadow), transparent);
        background-position: left, right; background-size: 0 100%, 0 100%; background-repeat: no-repeat;
        animation: juice-table-header-edges linear both; animation-timeline: scroll(nearest inline);
      }
      juice-table-scroll.juice-table-scroll--sticky-first:has(> .juice-table > thead)::before {
        background-image: none, radial-gradient(farthest-side at 100% 50%, var(--juice-table-edge-shadow), transparent);
      }
    }
    @keyframes juice-table-header-edges {
      0% { background-size: 0 100%, 0.75rem 100%; }
      2%, 98% { background-size: 0.75rem 100%, 0.75rem 100%; }
      100% { background-size: 0.75rem 100%, 0 100%; }
    }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuiceTableStyles {}

/** A native table in the system's style; `juiceNum` on a cell aligns figures to the end. */
@Directive({ selector: 'table[juiceTable]', host: { class: 'juice-table' } })
export class JuiceTable {
  constructor() {
    loadStyles(JuiceTableStyles);
  }
}

/**
 * A table that scrolls sideways when it doesn't fit: a labelled region with edge shadows and a sticky header. A tab stop, and a region
 * named by its `label`, only while the table overflows (JuiceOverflowTabStop): when it fits it is neither an empty stop nor a landmark.
 */
@Component({
  selector: 'juice-table-scroll',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
  host: {
    '[attr.role]': "named() ? 'region' : null",
    // The layout contract (layout README "Layout"): a named region that may scroll both ways.
    'data-juice-scroll': 'both',
    '[attr.aria-label]': 'named() ? label() : null',
    '[class.juice-table-scroll--sticky-first]': 'stickyFirst()',
  },
})
export class JuiceTableScroll {
  readonly label = input.required<string>();
  readonly stickyFirst = input(false, { transform: booleanAttribute });

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);
  private readonly tabStop = new JuiceOverflowTabStop(this.host);
  protected readonly named = signal(false);

  constructor() {
    loadStyles(JuiceTableStyles);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') { this.named.set(this.tabStop.update(true)); return; }
      const observer = new ResizeObserver(() => this.update());
      observer.observe(this.host);
      for (const child of Array.from(this.host.children)) observer.observe(child);
      this.destroyRef.onDestroy(() => observer.disconnect());
      this.update();
    });
  }

  /** A tab stop while the table overflows, not otherwise. */
  update(): void {
    const el = this.host;
    this.named.set(this.tabStop.update(el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1));
  }
}
