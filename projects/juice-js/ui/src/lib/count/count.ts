import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input, numberAttribute } from '@angular/core';

/** The count's colour: accent (the default: news), neutral (a quiet tally), bad (only counts that really are alerts). */
export type JuiceCountTone = 'accent' | 'neutral' | 'bad';

/**
 * A count on a control: unread notifications on a bell, items on a tab. Capped ("99+"), hidden at 0. It is drawn only:
 * `aria-hidden`, so the control must say the number as drawn in its own name ("Notifications 3 unread"; "99+" past the cap,
 * which also keeps the visible text in the name, WCAG 2.5.3), where a screen reader
 * hears it with the control. Place it on the control's corner with `juice-count--corner` (the control needs
 * `position: relative`), or inline after a label.
 *
 * ```html
 * <button juiceIconButton class="bell" [attr.aria-label]="'Notifications, ' + unread + ' unread'">
 *   <juice-icon name="notifications" /><juice-count class="juice-count--corner" [value]="unread" />
 * </button>
 * ```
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
    /* On a control's corner, ringed by the surface so it parts from the icon it overlaps. It starts past the middle and grows
       outward (logical: mirrored in RTL), so a wide count ("99+") never covers the icon. */
    .juice-count.juice-count--corner {
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 55%;
      translate: 0 -15%;
      box-shadow: 0 0 0 2px var(--juice-count-ring);
    }
    @media (forced-colors: active) { .juice-count { border: 1px solid CanvasText; } }
  `,
})
export class JuiceCount {
  readonly value = input(0, { transform: numberAttribute });
  /** Above this, "{max}+". */
  readonly max = input(99, { transform: numberAttribute });
  readonly tone = input<JuiceCountTone>('accent');

  protected readonly shown = computed(() => this.value() > 0);
  protected readonly text = computed(() => (this.value() > this.max() ? `${this.max()}+` : String(Math.max(0, Math.floor(this.value())))));
}
