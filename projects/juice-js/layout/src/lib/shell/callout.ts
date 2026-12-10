import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, input, model } from '@angular/core';
import { JuiceScrollRegion } from './scroll-region';

/** The callout's always-visible line (title and count): `<span juiceCalloutSummary>2 warnings</span>`. */
@Directive({ selector: '[juiceCalloutSummary]', host: { class: 'juice-callout__summary-text' } })
export class JuiceCalloutSummary {}

/**
 * A collapsible note on a page (findings, related logs): a `<details>` whose summary always shows; its body is a named y scroll region
 * capped at `--juice-callout-max-block-size`, so a long body never pushes the page's main content out of view. The border and the
 * margin sit outside the scroll box. Two-way: `[(open)]`.
 *
 * ```html
 * <juice-callout tone="warn" label="Findings"><span juiceCalloutSummary>Findings · 3</span> …</juice-callout>
 * ```
 */
@Component({
  selector: 'juice-callout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceScrollRegion],
  host: { 'class': 'juice-callout', '[class]': '"juice-callout--" + tone()' },
  template: `
    <details class="juice-callout__details" [open]="open()" (toggle)="onToggle($event)">
      <summary class="juice-callout__summary"><ng-content select="[juiceCalloutSummary]" /></summary>
      <juice-scroll-region class="juice-callout__body" [label]="label()"><ng-content /></juice-scroll-region>
    </details>
  `,
  styles: `
    .juice-callout { display: block; min-inline-size: 0; }
    .juice-callout__details {
      border: 1px solid var(--juice-callout-border); border-inline-start: 3px solid var(--juice-callout-tone); border-radius: var(--juice-callout-radius);
      background: var(--juice-callout-bg);
    }
    .juice-callout--info { --juice-callout-tone: var(--juice-color-info); }
    .juice-callout--warn { --juice-callout-tone: var(--juice-color-warn); }
    .juice-callout--bad { --juice-callout-tone: var(--juice-color-bad); }
    .juice-callout__summary { cursor: pointer; padding: var(--juice-space-2) var(--juice-space-3); }
    .juice-callout__summary:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
    .juice-callout__body { box-sizing: border-box; max-block-size: var(--juice-callout-max-block-size); padding: 0 var(--juice-space-3) var(--juice-space-2); }
  `,
})
export class JuiceCallout {
  readonly open = model(false);
  readonly tone = input<'info' | 'warn' | 'bad'>('info');
  /** The body's accessible name (what it lists). */
  readonly label = input.required<string>();

  protected onToggle(event: Event): void {
    this.open.set((event.target as HTMLDetailsElement).open);
  }
}
