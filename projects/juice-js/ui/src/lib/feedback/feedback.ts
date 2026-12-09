import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  numberAttribute,
  output,
} from '@angular/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceButton } from '../button/button';
import { JuiceVisuallyHidden } from '../core/visually-hidden';

export type JuiceBadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info';
export type JuiceSpinnerSize = 'sm' | 'md' | 'lg';

const STYLES = `
  juice-badge {
    display: inline-flex;
    align-items: center;
    padding: 0 var(--juice-space-2);
    border-radius: var(--juice-radius-full);
    background: var(--juice-badge-neutral-bg);
    color: var(--juice-badge-neutral-fg);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-text-xs);
    font-weight: var(--juice-weight-medium);
    line-height: 1.5rem;
    white-space: nowrap;
  }
  /* Each tone is a semantic foreground/background pair (the badge component tokens), readable at 4.5:1 in both themes. */
  juice-badge[data-tone='accent'] { background: var(--juice-badge-accent-bg); color: var(--juice-badge-accent-fg); }
  juice-badge[data-tone='ok'] { background: var(--juice-badge-ok-bg); color: var(--juice-badge-ok-fg); }
  juice-badge[data-tone='warn'] { background: var(--juice-badge-warn-bg); color: var(--juice-badge-warn-fg); }
  juice-badge[data-tone='bad'] { background: var(--juice-badge-bad-bg); color: var(--juice-badge-bad-fg); }
  juice-badge[data-tone='info'] { background: var(--juice-badge-info-bg); color: var(--juice-badge-info-fg); }

  juice-progress { display: block; height: 0.5rem; overflow: hidden; border-radius: var(--juice-radius-full); background: var(--juice-color-surface-sunken); }
  .juice-progress__bar { height: 100%; border-radius: inherit; background: var(--juice-color-accent); transition: width var(--juice-duration-normal) var(--juice-ease-standard); }
  juice-progress[data-indeterminate] .juice-progress__bar { width: 40%; animation: juice-progress-slide 1.2s var(--juice-ease-standard) infinite; }
  @keyframes juice-progress-slide { from { transform: translateX(-100%); } to { transform: translateX(250%); } }

  juice-spinner { display: inline-flex; flex: none; align-items: center; justify-content: center; }
  /* The waterfall: three bars draw in from their left edge in turn, hold, and fade; the dot pulses with them. */
  .juice-spinner__mark { display: block; width: 1.5rem; height: 1.5rem; }
  juice-spinner[data-size='sm'] .juice-spinner__mark { width: 1rem; height: 1rem; }
  juice-spinner[data-size='lg'] .juice-spinner__mark { width: 2.5rem; height: 2.5rem; }
  .juice-spinner__bar {
    fill: var(--juice-color-accent);
    transform-box: fill-box;
    transform-origin: left center;
    animation: juice-spinner-bar 1.5s cubic-bezier(.4, 0, .2, 1) infinite backwards;
  }
  .juice-spinner__bar--ink { fill: var(--juice-color-text); animation-delay: .15s; }
  .juice-spinner__bar--last { fill: var(--juice-ref-accent-partner); animation-delay: .3s; }
  .juice-spinner__dot { fill: var(--juice-ref-brand-cyan); stroke: var(--juice-color-text); stroke-width: 1.5; animation: juice-spinner-dot 1.5s ease-in-out .3s infinite backwards; }
  @media (prefers-reduced-motion: reduce) {
    .juice-spinner__bar, .juice-spinner__dot { animation: none; }
    juice-progress[data-indeterminate] .juice-progress__bar { animation-duration: 4s; }
  }
  @keyframes juice-spinner-bar {
    0% { transform: scaleX(0); opacity: 1; }
    45%, 72% { transform: scaleX(1); opacity: 1; }
    100% { transform: scaleX(1); opacity: 0; }
  }
  @keyframes juice-spinner-dot { 0%, 100% { opacity: .12; } 50% { opacity: 1; } }

  .juice-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--juice-space-3);
    padding: var(--juice-space-8);
    color: var(--juice-color-text);
    font-family: var(--juice-font-sans);
    text-align: center;
  }
  .juice-state__icon { color: var(--juice-color-text-muted); }
  .juice-state__title { margin: 0; font-size: var(--juice-text-lg); font-weight: var(--juice-weight-semibold); }
  .juice-state__text { margin: 0; max-width: 40ch; color: var(--juice-color-text-muted); font-size: var(--juice-text-sm); }
  .juice-state--error .juice-state__title { color: var(--juice-color-bad); }
`;

const COMMON = { changeDetection: ChangeDetectionStrategy.OnPush, encapsulation: ViewEncapsulation.None, styles: STYLES } as const;

/** Small status pill. The tone is conveyed by the text, so do not rely on colour alone. */
@Component({
  selector: 'juice-badge',
  template: '<ng-content />',
  ...COMMON,
  host: { '[attr.data-tone]': 'tone()' },
})
export class JuiceBadge {
  readonly tone = input<JuiceBadgeTone>('neutral');
}

/** Progress bar. With a `value` (0..max) it reports `aria-valuenow`; without one it is indeterminate. */
@Component({
  selector: 'juice-progress',
  template: `<div class="juice-progress__bar" [style.width.%]="percent()"></div>`,
  ...COMMON,
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'clamped()',
    '[attr.aria-label]': 'label()',
    '[attr.data-indeterminate]': 'clamped() === null ? "" : null',
  },
})
export class JuiceProgress {
  readonly value = input<number | null | undefined, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v)),
  });
  readonly max = input(100, { transform: numberAttribute });
  readonly label = input('Progress');

  protected readonly clamped = computed(() => {
    const v = this.value();
    return v == null ? null : Math.min(Math.max(v, 0), this.max());
  });
  protected readonly percent = computed(() => {
    const v = this.clamped();
    return v == null || this.max() <= 0 ? null : (v / this.max()) * 100;
  });
}

/** Indeterminate activity indicator. The label is read by assistive tech through `role=status`. */
@Component({
  selector: 'juice-spinner',
  imports: [JuiceVisuallyHidden],
  template: `<svg class="juice-spinner__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect class="juice-spinner__bar" x="8" y="16" width="30" height="7" rx="3.5" />
      <rect class="juice-spinner__bar juice-spinner__bar--ink" x="18" y="28" width="26" height="7" rx="3.5" />
      <rect class="juice-spinner__bar juice-spinner__bar--last" x="28" y="40" width="20" height="7" rx="3.5" />
      <circle class="juice-spinner__dot" cx="55" cy="43.5" r="4" />
    </svg><span juiceVisuallyHidden>{{ label() }}</span>`,
  ...COMMON,
  host: { role: 'status', '[attr.data-size]': 'size()' },
})
export class JuiceSpinner {
  readonly size = input<JuiceSpinnerSize>('md');
  readonly label = input('Loading');
}

/** Nothing-here state with an optional icon, description and a projected action. */
@Component({
  selector: 'juice-empty-state',
  imports: [JuiceIcon],
  template: `
    @if (icon()) {
      <juice-icon class="juice-state__icon" [name]="icon()" [size]="32" />
    }
    <p class="juice-state__title">{{ title() }}</p>
    @if (description()) {
      <p class="juice-state__text">{{ description() }}</p>
    }
    <ng-content />
  `,
  ...COMMON,
  host: { class: 'juice-state' },
})
export class JuiceEmptyState {
  readonly icon = input('');
  readonly title = input.required<string>();
  readonly description = input('');
}

/** Loading placeholder for a region: spinner plus visible label. */
@Component({
  selector: 'juice-loading-state',
  imports: [JuiceSpinner],
  template: `<juice-spinner [label]="label()" /><p class="juice-state__text" aria-hidden="true">{{ label() }}</p>`,
  ...COMMON,
  host: { class: 'juice-state' },
})
export class JuiceLoadingState {
  readonly label = input('Loading');
}

/** Failure state with a retry action. `error` may be an `Error`, a string or anything else (shown generically). */
@Component({
  selector: 'juice-error-state',
  imports: [JuiceButton],
  template: `
    <p class="juice-state__title">{{ title() }}</p>
    @if (message()) {
      <p class="juice-state__text">{{ message() }}</p>
    }
    <button juiceButton variant="secondary" (click)="retry.emit()">{{ retryLabel() }}</button>
  `,
  ...COMMON,
  host: { class: 'juice-state juice-state--error', role: 'alert' },
})
export class JuiceErrorState {
  readonly title = input('Something went wrong');
  readonly error = input<unknown>(null);
  readonly retryLabel = input('Try again');
  readonly retry = output<void>();

  protected readonly message = computed(() => {
    const e = this.error();
    if (typeof e === 'string') return e;
    if (e instanceof Error) return e.message;
    return '';
  });
}
