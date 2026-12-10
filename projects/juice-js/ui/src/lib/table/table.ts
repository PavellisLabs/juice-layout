import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, booleanAttribute, input } from '@angular/core';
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

/** A table that scrolls sideways when it doesn't fit: a labelled, keyboard-scrollable region with edge shadows and a sticky header. */
@Component({
  selector: 'juice-table-scroll',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
  host: {
    role: 'region',
    tabindex: '0',
    // The layout contract (layout README "Layout"): a named region that may scroll both ways.
    'data-juice-scroll': 'both',
    '[attr.aria-label]': 'label()',
    '[class.juice-table-scroll--sticky-first]': 'stickyFirst()',
  },
})
export class JuiceTableScroll {
  readonly label = input.required<string>();
  readonly stickyFirst = input(false, { transform: booleanAttribute });

  constructor() {
    loadStyles(JuiceTableStyles);
  }
}
