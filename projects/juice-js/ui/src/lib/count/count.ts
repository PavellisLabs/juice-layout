import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input, numberAttribute } from '@angular/core';

/** Accent by default (a count is news); bad only for counts that are alerts. */
export type JuiceCountTone = 'accent' | 'neutral' | 'bad';

/**
 * A count on a control (unread items), capped at 99+ and hidden at 0. It is aria-hidden: the control's name must say the number as
 * drawn ("Notifications 99+ unread", WCAG 2.5.3). `juice-count--corner` puts it on a `position: relative` icon button.
 */
@Component({
  selector: 'juice-count',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: '{{ text() }}',
  host: {
    class: 'juice-count',
    'aria-hidden': 'true',
    '[attr.data-tone]': 'tone()',
    '[hidden]': '!shown()',
  },
  styles: `
    .juice-count {
      --_bg: var(--juice-count-bg);
      --_fg: var(--juice-count-fg);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-inline-size: var(--juice-count-min-size);
      block-size: var(--juice-count-min-size);
      padding-inline: var(--juice-count-padding-x);
      border-radius: var(--juice-count-radius);
      background: var(--_bg);
      color: var(--_fg);
      font-family: var(--juice-font-sans);
      font-size: var(--juice-count-font-size);
      font-weight: var(--juice-count-font-weight);
      font-variant-numeric: tabular-nums;
      line-height: 1;
      white-space: nowrap;
      pointer-events: none;
    }
    .juice-count[hidden] { display: none; }
    .juice-count[data-tone='neutral'] { --_bg: var(--juice-count-neutral-bg); --_fg: var(--juice-count-neutral-fg); }
    .juice-count[data-tone='bad'] { --_bg: var(--juice-count-bad-bg); --_fg: var(--juice-count-bad-fg); }
    /* Grows outward from past the icon's middle, so "99+" never covers the icon. */
    .juice-count.juice-count--corner {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 55%;
      translate: 0 -15%;
      border: 1px solid var(--_fg); /* parts it from the icon on any surface (3:1) */
    }
    @media (forced-colors: active) { .juice-count { border: 1px solid CanvasText; } }
  `,
})
export class JuiceCount {
  readonly value = input(0, { transform: numberAttribute });
  readonly tone = input<JuiceCountTone>('accent');

  protected readonly shown = computed(() => this.value() > 0);
  protected readonly text = computed(() => (this.value() > 99 ? '99+' : String(Math.max(0, Math.floor(this.value())))));
}
