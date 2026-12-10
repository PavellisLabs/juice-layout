import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation, computed, input, model } from '@angular/core';
import { JUICE_ICONS, JuiceIcon } from '@juice-js/icons';
import { CircleAlert, Info, TriangleAlert } from 'lucide';
import { JuiceVisuallyHidden } from '@juice-js/ui';
import { JuiceScrollRegion } from './scroll-region';

const TONES = {
  info: { icon: 'info', text: 'Note:' },
  warn: { icon: 'triangle-alert', text: 'Warning:' },
  bad: { icon: 'circle-alert', text: 'Problem:' },
};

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
  imports: [JuiceScrollRegion, JuiceIcon, JuiceVisuallyHidden],
  // Its own icons: a page that registers none still shows the tone.
  providers: [{ provide: JUICE_ICONS, multi: true, useValue: { 'info': Info, 'triangle-alert': TriangleAlert, 'circle-alert': CircleAlert } }],
  host: { 'class': 'juice-callout', '[class]': '"juice-callout--" + tone()', 'role': 'note' },
  template: `
    <details class="juice-callout__details" [open]="open()" (toggle)="onToggle($event)">
      <!-- The tone in an icon and in words, never in the border colour alone. -->
      <summary class="juice-callout__summary"><juice-icon class="juice-callout__icon" [name]="look().icon" /><span juiceVisuallyHidden>{{ look().text }}</span>
        <ng-content select="[juiceCalloutSummary]" /></summary>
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
    .juice-callout__summary {
      display: flex; align-items: center; gap: var(--juice-space-2); box-sizing: border-box; min-block-size: var(--juice-target-size);
      cursor: pointer; padding: var(--juice-space-2) var(--juice-space-3);
    }
    .juice-callout__icon { color: var(--juice-callout-tone); }
    .juice-callout__summary:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
    .juice-callout__body { box-sizing: border-box; max-block-size: var(--juice-callout-max-block-size); padding: 0 var(--juice-space-3) var(--juice-space-2); }
  `,
})
export class JuiceCallout {
  readonly open = model(false);
  readonly tone = input<'info' | 'warn' | 'bad'>('info');
  /** The body's accessible name (what it lists). */
  readonly label = input.required<string>();
  protected readonly look = computed(() => TONES[this.tone()]);

  protected onToggle(event: Event): void {
    this.open.set((event.target as HTMLDetailsElement).open);
  }
}
